"""Offline only. No Google credentials, network or target project required."""
import json
import subprocess
import unittest
from unittest.mock import patch

import cloud_access as audit


def fixture(*args, projection="json"):
    if args[0] == "projects" and args[1] == "describe":
        return audit.NUMBER
    if args[0] == "run":
        return audit.WORKER
    if args[0] == "firestore":
        return {"locationId": audit.REGION, "type": "FIRESTORE_NATIVE"}
    if args[0] == "iam" and args[1] == "workload-identity-pools":
        return {"attributeCondition": audit.EXPECTED_CONDITION, "state": "ACTIVE",
                "oidc": {"issuerUri": "https://token.actions.githubusercontent.com"},
                "attributeMapping": {"attribute.repository_id": "assertion.repository_id"}}
    if args[0] == "iam":
        return {"bindings": [{"role": "roles/iam.workloadIdentityUser", "members": [
            "principalSet://iam.googleapis.com/" + audit.PROVIDER + "/attribute.repository_id/1499053432"]}]}
    if args[0] == "storage":
        return {"bindings": [{"role": "roles/storage.objectCreator",
                              "members": ["serviceAccount:" + audit.WORKER]}]}
    path = f"projects/{audit.PROJECT}/databases/{audit.DATABASE}"
    return {"bindings": [{"role": "roles/datastore.user", "members": ["serviceAccount:" + audit.WORKER],
                          "condition": {"expression": f"resource.name == '{path}' || resource.name.startsWith('{path}/')"}}]}


class CloudAccess(unittest.TestCase):
    def test_template_only(self):
        summary = audit.inspect(fixture)
        self.assertEqual(summary.pop("otherViewerBinding"), "not-seen")
        self.assertEqual(summary.pop("liveTest"), "not-run")
        self.assertEqual(len(summary), 7)
        self.assertEqual(set(summary.values()), {"match"})

    def test_stop_at_project_mismatch(self):
        calls = []
        for result in [None, "123456789"]:
            def read(*args, **kwargs):
                calls.append(args)
                return result
            self.assertEqual(audit.inspect(read)["project"], "unknown" if result is None else "review")
        self.assertEqual(calls, [("projects", "describe", audit.PROJECT)] * 2)

    def test_reject_broader_bindings_without_echoing_policy(self):
        def read(*args, **kwargs):
            body = fixture(*args, **kwargs)
            if args[0] == "iam" and args[1] == "workload-identity-pools":
                body["attributeCondition"] += " || true"
            if args[:2] == ("projects", "get-iam-policy"):
                del body["bindings"][0]["condition"]
            if args[0] == "storage":
                body["bindings"].append({"role": "roles/storage.objectViewer",
                                         "members": ["serviceAccount:private@example.invalid"],
                                         "condition": {"expression": "private"}})
            return body
        result = audit.inspect(read)
        self.assertEqual(result["releaseProvider"], "review")
        self.assertEqual(result["workerDatabase"], "review")
        self.assertEqual(result["otherViewerBinding"], "bucket-conditional")
        self.assertNotIn("private", json.dumps(result))
        self.assertNotIn("@", json.dumps(result))

    def test_partial_view_is_not_a_missing_identity(self):
        for policy in [None, {}, {"bindings": None}]:
            self.assertEqual(audit.binding(policy, "role", "account"), "unknown")
            self.assertEqual(audit.reader_hint(policy, policy), "unknown")
        viewer = {"role": "roles/storage.objectViewer", "members": [
            "serviceAccount:" + audit.WORKER, "serviceAccount:" + audit.DEPLOY, "user:ignored@example.invalid"]}
        self.assertEqual(audit.reader_hint({"bindings": [viewer]}, None), "unknown")
        self.assertEqual(audit.reader_hint({"bindings": [viewer]}, {"bindings": []}), "not-seen")

    def test_only_fixed_describe_and_policy_queries(self):
        def fake_run(cmd, **options):
            self.assertEqual(cmd[0], "gcloud")
            self.assertIn("--project=" + audit.PROJECT, cmd)
            self.assertEqual(options["stderr"], subprocess.DEVNULL)
            self.assertFalse(options.get("shell"))
            args = cmd[1:-3]
            verb = next(i for i, arg in enumerate(args) if arg in ("describe", "get-iam-policy"))
            self.assertIn(tuple(args[:verb+1]), {
                ("projects", "describe"), ("iam", "workload-identity-pools", "providers", "describe"),
                ("iam", "service-accounts", "get-iam-policy"), ("projects", "get-iam-policy"),
                ("run", "jobs", "describe"), ("firestore", "databases", "describe"),
                ("storage", "buckets", "get-iam-policy")})
            reply = fixture(*args)
            return subprocess.CompletedProcess(cmd, 0, reply if isinstance(reply, str) else json.dumps(reply))
        with patch("subprocess.run", side_effect=fake_run) as cli:
            self.assertEqual(audit.inspect(), audit.inspect(fixture))
            self.assertEqual(cli.call_count, 7)

    def test_no_raw_error_on_failure(self):
        for exc in [FileNotFoundError(), subprocess.CalledProcessError(1, "private"),
                    subprocess.TimeoutExpired("private", 45)]:
            with patch("subprocess.run", side_effect=exc):
                self.assertEqual(audit.inspect(), {"project": "unknown", "liveTest": "not-run"})


if __name__ == "__main__":
    unittest.main()
