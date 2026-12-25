"""Exercise the owner window against in-memory CLI policies and GitHub results."""
from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
import json
import unittest
from unittest.mock import patch

import ci_memory_window as ci


class MemoryWindowTests(unittest.TestCase):
    def setUp(self):
        self.policies = {
            "reader": [],
            "writer": [dict(role="roles/iam.serviceAccountUser", members=[ci.CD])],
            "archive": [dict(role="roles/storage.objectCreator", members=["serviceAccount:" + ci.WRITER]),
                        dict(role=ci.VIEW, members=["user:existing@example.org"])],
        }
        self.before = deepcopy(self.policies)
        self.edits, self.dispatches, self.auth = [], [], []
        self.owner, self.run_visible, self.deploy = True, False, "skipped"
        self.fault, self.elapsed, self.logs = "", 0, StringIO()

    def command(self, args, **kwargs):
        if args[0] == "git":
            return ci.HEAD + " refs/heads/main"
        if args[:2] == ("gh", "api"):
            if not self.owner:
                raise FileNotFoundError()
            return "20358000"
        if args[:3] == ("gh", "workflow", "run"):
            self.dispatches.append(args)
            if self.fault == "dispatch":
                raise ci.subprocess.TimeoutExpired(args, 40)
            return ""
        self.assertEqual(args[0], "gcloud")
        if args[1] == "config":
            return "(unset)"
        if args[1] == "auth":
            return "owner@example.org"
        for flag in ("--project=" + ci.PROJECT, "--account=owner@example.org", "--quiet"):
            self.assertIn(flag, args)
        if args[1] == "projects":
            if args[2] == "describe":
                return dict(projectNumber=ci.NUMBER, projectId=ci.PROJECT)
            return dict(bindings=[dict(role="roles/owner", members=["user:owner@example.org"])])
        if args[2] == "roles":
            return dict(name=ci.MINT, stage="GA", includedPermissions=["iam.serviceAccounts.getAccessToken"])
        if args[3] == "describe":
            return dict(email=args[4], projectId=ci.PROJECT, displayName="Tital synthetic restore verifier")
        if args[3] == "keys":
            return []
        target = next(k for k, v in ci.TARGETS.items() if v == (args[1], args[2], args[4]))
        rows = self.policies[target]
        if args[3] == "get-iam-policy":
            return dict(etag="existing", bindings=rows)
        self.edits.append((target, args[3], args[5:]))
        member, role, cond = args[5:8]
        title, expr = cond.removeprefix("--condition=title=").split(",expression=")
        row = dict(members=[member.removeprefix("--member=")], role=role.removeprefix("--role="),
                   condition=dict(title=title, expression=expr))
        if args[3] == "add-iam-policy-binding":
            rows.append(row)
            if self.fault == "lost-add" and target == "reader":
                raise ci.subprocess.TimeoutExpired(args, 40)
        else:
            self.assertEqual(args[3], "remove-iam-policy-binding")
            if self.fault == "remove" and target == "writer":
                raise OSError("private detail")
            rows.remove(row)
        return {}

    def github(self, path, authenticated):
        self.auth.append(authenticated)
        if path.endswith("/jobs"):
            return dict(jobs=[dict(name=ci.JOB, status="completed", conclusion="success"),
                              dict(name="test", conclusion="skipped"), dict(name="deploy", conclusion=self.deploy)])
        rows = [dict(id=ci.FIRST, head_sha=ci.HEAD, run_attempt=1, conclusion="failure")]
        if self.run_visible or self.dispatches or "OPEN-GITHUB" in self.logs.getvalue():
            rows.append(dict(id=ci.FIRST + 1, head_sha=ci.HEAD, run_attempt=1, event="workflow_dispatch",
                             head_branch="main", repository=dict(id=1499053432)))
        return dict(workflow_runs=rows)

    def execute(self):
        def cli(args, **kwargs):
            data = self.command(args, **kwargs)
            return ci.subprocess.CompletedProcess(args, 0, data if isinstance(data, str) else json.dumps(data))

        def sleep(seconds):
            self.elapsed += seconds

        with patch.dict(ci.os.environ, {}, clear=True), patch.object(ci.subprocess, "run", side_effect=cli), \
             patch.object(ci, "github", side_effect=self.github), patch.object(ci.time, "sleep", sleep), \
             patch.object(ci.time, "monotonic", lambda: self.elapsed), patch.object(ci.time, "time", lambda: 0), \
             redirect_stdout(self.logs):
            result = ci.Window().execute()
        self.assertNotIn("owner@example.org", self.logs.getvalue())
        self.assertNotIn("private detail", self.logs.getvalue())
        return result

    def test_exact_scope_and_auto_dispatch(self):
        result = self.execute()
        self.assertEqual(result["job"], "success")
        self.assertEqual(self.dispatches, [("gh", "workflow", "run", "release.yml", "--repo",
                                            "github.com/amin076/tital-research", "--ref", "main",
                                            "-f", "operation=memory-check")])
        self.assertTrue(all(self.auth))
        self.assertEqual(result["cleanup"], dict(reader=True, writer=True, archive=True))
        self.assertEqual(self.policies, self.before)
        self.assertEqual(len(self.edits), 6)
        self.assertLessEqual(ci.WINDOW, 900)
        self.assertEqual(ci.SPACE, "science-lab-verify-4e18583e-c471-4a1c-97cc-3bb445f23136")
        for i, (target, operation, flags) in enumerate(self.edits[:3]):
            self.assertEqual(operation, "add-iam-policy-binding")
            self.assertEqual(self.edits[-1-i], (target, "remove-iam-policy-binding", flags))
            expr = f"request.time >= timestamp('{ci.utc(0)}') && request.time < timestamp('{ci.utc(ci.WINDOW)}')"
            if target == "archive":
                expr += (" && resource.type == 'storage.googleapis.com/Object'"
                         f" && resource.name.startsWith('projects/_/buckets/{ci.BUCKET}/objects/science-lab/{ci.SPACE}/')")
                self.assertEqual(flags[:2], ("--member=" + ci.READ, "--role=roles/storage.objectViewer"))
            else:
                self.assertEqual(flags[:2], ("--member=" + ci.CD, "--role=projects/" + ci.PROJECT + "/roles/TitalSyntheticMint"))
            self.assertEqual(flags[2].split(",expression=")[1], expr)

    def test_manual_dispatch_without_gh(self):
        self.owner = False
        self.assertEqual(self.execute()["job"], "success")
        self.assertFalse(self.dispatches or any(self.auth))
        self.assertIn("main > memory-check", self.logs.getvalue())
        self.assertEqual(self.policies, self.before)

    def test_uncertain_dispatch_is_never_repeated_or_treated_as_release(self):
        self.fault, self.deploy = "dispatch", "success"
        self.assertEqual(self.execute()["job"], "review")
        self.assertEqual(len(self.dispatches), 1)
        self.assertEqual(self.policies, self.before)

    def test_lost_add_response_removes_both_grants_before_dispatch(self):
        self.fault = "lost-add"
        self.assertEqual(self.execute()["cleanup"], dict(reader=True, archive=True))
        self.assertFalse(self.dispatches)
        self.assertEqual(self.policies, self.before)

    def test_failed_cleanup_is_reported_and_does_not_block_other_removals(self):
        self.fault = "remove"
        self.assertEqual(self.execute()["cleanup"], dict(reader=True, archive=True, writer=False))
        self.assertIn("CHECK-IAM writer", self.logs.getvalue())
        self.assertEqual(self.policies["writer"][:-1], self.before["writer"])
        for target in ("archive", "reader"):
            self.assertEqual(self.policies[target], self.before[target])

    def test_newer_run_blocks_all_changes(self):
        self.run_visible = True
        self.assertEqual(self.execute()["stage"], "github-history")
        self.assertFalse(self.edits or self.dispatches)

    def test_preexisting_reader_grant_never_removed_or_replaced(self):
        self.policies["archive"].append(dict(role=ci.VIEW, members=[ci.READ]))
        previous = deepcopy(self.policies)
        self.assertEqual(self.execute()["stage"], "policies")
        self.assertFalse(self.edits or self.dispatches)
        self.assertEqual(self.policies, previous)

    def test_interrupted_monitor_removes_only_its_own_bindings(self):
        with patch.object(ci.Window, "watch", side_effect=KeyboardInterrupt):
            result = self.execute()
        self.assertEqual(result["job"], "unverified")
        self.assertEqual(result["cleanup"], dict(reader=True, writer=True, archive=True))
        self.assertEqual(self.policies, self.before)
        self.assertEqual(len(self.dispatches), 1)

    def test_timeout_without_run_does_not_open_another_window(self):
        self.owner = False
        with patch.object(ci, "new_run", return_value=None):
            result = self.execute()
        self.assertEqual((result["stage"], result["job"]), ("monitor-timeout", "unverified"))
        self.assertFalse(self.dispatches)
        self.assertEqual(self.policies, self.before)
        self.assertLessEqual(self.elapsed, ci.WINDOW)

    def test_branch_drift_before_dispatch_revokes_grants(self):
        with patch.object(ci, "check_head", side_effect=[None, None, ValueError()]):
            self.assertEqual(self.execute()["stage"], "dispatch-check")
        self.assertFalse(self.dispatches)
        self.assertEqual(self.policies, self.before)

    def test_prior_cloud_shell_reservation_stops_before_authorization(self):
        with patch.object(ci.Path, "exists", return_value=True):
            self.assertEqual(self.execute()["stage"], "previous-attempt")
        self.assertFalse(self.edits or self.auth or self.dispatches)
