"""Owner-side, one-shot IAM window for the pinned GitHub memory check.

Standard library only. Do not copy credentials or give IAM administration to CI.
This command never runs the probe locally, releases, creates identities or requests
tokens for the worker or reader. Only the reviewed GitHub action runs the probe.
"""
import fcntl
import http.client
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time
import uuid

PROJECT = "tital-research-234612f6c9"
NUMBER = "891170111945"
DOMAIN = "@" + PROJECT + ".iam.gserviceaccount.com"
WRITER = "research-worker" + DOMAIN
READER = "research-lab-restore" + DOMAIN
CD = "serviceAccount:research-cd" + DOMAIN
READ = "serviceAccount:" + READER
MINT = "projects/" + PROJECT + "/roles/TitalSyntheticMint"
VIEW = "roles/storage.objectViewer"
BUCKET = PROJECT + "-documents-v2"
SPACE = "science-lab-verify-4e18583e-c471-4a1c-97cc-3bb445f23136"
PREFIX = "projects/_/buckets/" + BUCKET + "/objects/science-lab/" + SPACE + "/"
REPO = "amin076/tital-research"
URL = "https://github.com/" + REPO
WORKFLOW = "release.yml"
HEAD = "044041a16629a143e64d04a52c34b08dc852d5d6"
FIRST = 51718432392
JOB = "Isolated synthetic memory restore"
WINDOW = 14 * 60
TARGETS = {
    "archive": ("storage", "buckets", "gs://" + BUCKET),
    "reader": ("iam", "service-accounts", READER),
    "writer": ("iam", "service-accounts", WRITER),
}


def say(*args, **kwargs):
    try:
        print(*args, **kwargs)
    except OSError:
        # A disconnected terminal must not interrupt revocation.
        pass


def require(value):
    if not value:
        raise ValueError("check failed")


def run(*args):
    return subprocess.run(args, check=True, stdin=subprocess.DEVNULL, capture_output=True,
                          text=True, timeout=40, env=dict(os.environ, GH_PROMPT_DISABLED="1",
                          GH_HOST="github.com", GH_NO_UPDATE_NOTIFIER="1",
                          GIT_TERMINAL_PROMPT="0")).stdout.strip()


def utc(seconds):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(seconds))


def grants(start):
    end = utc(start + WINDOW)
    ident = "TitalOnce" + uuid.uuid4().hex
    rule = f"request.time >= timestamp('{utc(start)}') && request.time < timestamp('{end}')"
    result = {}
    for target in TARGETS:
        expr = rule
        if target == "archive":
            expr += (" && resource.type == 'storage.googleapis.com/Object'"
                     f" && resource.name.startsWith('{PREFIX}')")
        result[target] = dict(member=READ if target == "archive" else CD,
                              role=VIEW if target == "archive" else MINT,
                              condition=dict(title=ident + target, expression=expr))
    return result


def check_head():
    ref = run("git", "ls-remote", "--exit-code", URL + ".git", "refs/heads/main")
    require(ref.split() == [HEAD, "refs/heads/main"])


def gh_owner():
    try:
        return run("gh", "api", "--hostname", "github.com", "user", "--jq", ".id") == "20358000"
    except (OSError, subprocess.SubprocessError):
        return False


def github(path, authenticated):
    path = "/repos/" + REPO + "/actions/" + path
    if authenticated:
        return json.loads(run("gh", "api", "--hostname", "github.com", path))
    conn = http.client.HTTPSConnection("api.github.com", timeout=12)
    try:
        conn.request("GET", path, headers={"User-Agent": "Tital-Cloud-Memory-Check",
                                          "Accept": "application/vnd.github+json"})
        res = conn.getresponse()
        if res.status in (403, 429):
            raise PermissionError()
        require(res.status == 200)
        return json.loads(res.read(1000000))
    finally:
        conn.close()


def new_run(authenticated):
    rows = github("workflows/" + WORKFLOW + "/runs?branch=main&per_page=10", authenticated)["workflow_runs"]
    require(any(r["id"] == FIRST and r["head_sha"] == HEAD and r["run_attempt"] == 1 and
                r["conclusion"] == "failure" for r in rows))
    recent = [r for r in rows if r["id"] > FIRST]
    if not recent:
        return None
    require(len(recent) == 1)
    row = recent[0]
    require(row["event"] == "workflow_dispatch" and row["head_sha"] == HEAD and
            row["run_attempt"] == 1 and row["head_branch"] == "main" and
            row["repository"]["id"] == 1499053432)
    return int(row["id"])


class Window:
    def __init__(self):
        self.account = None
        self.pending = {}
        self.verified = set()
        self.report = {"stage": "preflight", "cleanup": {}, "run": None, "job": "unverified"}

    def gc(self, *args):
        flags = ["--project=" + PROJECT, "--quiet", "--format=json"]
        if self.account:
            flags.append("--account=" + self.account)
        output = run("gcloud", *args, *flags)
        if any(x in args for x in ("add-iam-policy-binding", "remove-iam-policy-binding")):
            return None  # Always read the policy back separately.
        return json.loads(output or "null")

    def rows(self, target):
        service, kind, name = TARGETS[target]
        policy = self.gc(service, kind, "get-iam-policy", name)
        require(isinstance(policy, dict) and bool(policy.get("etag")))
        return policy.get("bindings", [])

    def inventory(self):
        self.report["stage"] = "owner"
        require(not any(os.environ.get(k) for k in (
            "CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT", "CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE",
            "CLOUDSDK_AUTH_ACCESS_TOKEN", "CLOUDSDK_AUTH_ACCESS_TOKEN_FILE")))
        require(run("gcloud", "config", "get-value", "auth/impersonate_service_account",
                    "--quiet") in ("", "(unset)"))
        self.account = run("gcloud", "auth", "list", "--filter=status:ACTIVE", "--format=value(account)")
        require(re.fullmatch(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+", self.account)
                and not self.account.endswith("gserviceaccount.com"))
        project = self.gc("projects", "describe", PROJECT)
        require(str(project["projectNumber"]) == NUMBER and project["projectId"] == PROJECT)
        policy = self.gc("projects", "get-iam-policy", PROJECT)["bindings"]
        require(any(b["role"] == "roles/owner" and not b.get("condition") and
                    "user:" + self.account in b["members"] for b in policy))
        require(not any(READ in b["members"] for b in policy))
        self.report["stage"] = "existing-role"
        role = self.gc("iam", "roles", "describe", "TitalSyntheticMint")
        require(role["name"] == MINT and not role.get("deleted") and role["stage"] == "GA"
                and role["includedPermissions"] == ["iam.serviceAccounts.getAccessToken"])
        for name, email in (("writer", WRITER), ("cd", CD.split(":")[1]), ("reader", READER)):
            self.report["stage"] = "identity-" + name
            sa = self.gc("iam", "service-accounts", "describe", email)
            require(sa["email"] == email and sa["projectId"] == PROJECT and not sa.get("disabled"))
            if email == READER:
                require(sa["displayName"] == "Tital synthetic restore verifier")
        self.report["stage"] = "reader-keys"
        require(self.gc("iam", "service-accounts", "keys", "list", "--iam-account=" + READER,
                        "--managed-by=user") == [])
        self.report["stage"] = "policies"
        require(not self.rows("reader"))
        worker = self.rows("writer")
        require(all(b["role"] == "roles/iam.serviceAccountUser" for b in worker if CD in b["members"]))
        bucket = self.rows("archive")
        require(not any(READ in b["members"] for b in bucket))
        require(any(b["role"] == "roles/storage.objectCreator" and not b.get("condition")
                    and "serviceAccount:" + WRITER in b["members"] for b in bucket))

    def present(self, target, grant):
        return any(b["role"] == grant["role"] and grant["member"] in b["members"] and
                   b.get("condition", {}).get("title") == grant["condition"]["title"] and
                   b["condition"]["expression"] == grant["condition"]["expression"]
                   for b in self.rows(target))

    def edit(self, target, grant, operation):
        service, kind, name = TARGETS[target]
        c = grant["condition"]
        self.gc(service, kind, operation + "-iam-policy-binding", name,
                "--member=" + grant["member"], "--role=" + grant["role"],
                "--condition=title=" + c["title"] + ",expression=" + c["expression"])

    def cleanup(self):
        for target, grant in reversed(list(self.pending.items())):
            self.report["cleanup"][target] = False
            for delay in (0, 2, 5):
                time.sleep(delay)
                try:
                    if self.present(target, grant):
                        self.edit(target, grant, "remove")
                    elif target not in self.verified and delay != 5:
                        # An add may have committed after a timeout. Recheck it.
                        continue
                    if not any(b.get("condition", {}).get("title") == grant["condition"]["title"]
                               and grant["member"] in b["members"] for b in self.rows(target)):
                        self.report["cleanup"][target] = True
                        break
                except Exception:
                    continue
            if not self.report["cleanup"][target]:
                say("CHECK-IAM", target, grant["condition"]["title"], flush=True)

    def watch(self, authenticated, deadline):
        self.report["stage"] = "monitor"
        while time.monotonic() < deadline:
            try:
                if self.report["run"] is None:
                    rid = new_run(authenticated)
                    if rid:
                        self.report["run"] = rid
                        say("RUN", URL + "/actions/runs/" + str(rid), flush=True)
                if self.report["run"]:
                    jobs = github("runs/" + str(self.report["run"]) + "/jobs", authenticated)["jobs"]
                    memory = [j for j in jobs if j["name"] == JOB]
                    if len(memory) == 1 and memory[0]["status"] == "completed":
                        self.report["job"] = ("success" if memory[0]["conclusion"] == "success"
                            and all(any(j["name"] == name and j["conclusion"] == "skipped"
                                        for j in jobs) for name in ("test", "deploy")) else "review")
                        self.report["stage"] = "finished"
                        return
            except Exception:
                # Monitoring can fail. Never dispatch a second time or extend a grant.
                pass
            time.sleep(18)
        self.report["stage"] = "monitor-timeout"

    def execute(self):
        try:
            self.report["stage"] = "previous-attempt"
            require(not (Path.home() / ".tital-memory-pending.jsonl").exists())
            self.report["stage"] = "github-preflight"
            check_head()
            authenticated = gh_owner()
            self.report["stage"] = "github-history"
            require(new_run(authenticated) is None)
            self.inventory()
            self.report["stage"] = "reviewed-main"
            check_head()
            say("Preflight OK. Adding 3 conditional bindings. Keep this tab open.", flush=True)
            start = int(time.time())
            deadline = time.monotonic() + WINDOW - 30
            self.report["expiresUTC"] = utc(start + WINDOW)
            for target, grant in grants(start).items():
                self.report["stage"] = "add-" + target
                require(not self.present(target, grant))
                self.pending[target] = grant
                self.edit(target, grant, "add")
                for wait in (0, 2, 4, 8):
                    time.sleep(wait)
                    if self.present(target, grant):
                        self.verified.add(target)
                        break
                require(target in self.verified)
            say("Waiting 120 seconds for IAM. Expiry:", self.report["expiresUTC"], flush=True)
            time.sleep(120)
            self.report["stage"] = "dispatch-check"
            check_head()
            require(new_run(authenticated) is None and deadline - time.monotonic() > 300)
            require(time.time() + 300 < start + WINDOW)
            if authenticated:
                self.report["stage"] = "dispatch"
                say("Requesting memory-check once via GitHub CLI.", flush=True)
                try:
                    run("gh", "workflow", "run", WORKFLOW, "--repo", "github.com/" + REPO,
                        "--ref", "main", "-f", "operation=memory-check")
                except (OSError, subprocess.SubprocessError):
                    say("Dispatch uncertain. Do not retry. Watching GitHub.", flush=True)
            else:
                say("OPEN-GITHUB", URL + "/actions/workflows/" + WORKFLOW, flush=True)
                say("Run workflow > main > memory-check > Run workflow (once). Never select release.", flush=True)
            self.watch(authenticated, deadline)
        except (Exception, KeyboardInterrupt) as exc:
            if isinstance(exc, PermissionError) and self.report["stage"] in ("github-history", "dispatch-check"):
                self.report["stage"] = "github-api-denied"
            say("Stopped at", self.report["stage"], "- do not repeat.", flush=True)
        finally:
            if __name__ == "__main__":
                for signum in (signal.SIGHUP, signal.SIGINT, signal.SIGTERM):
                    signal.signal(signum, signal.SIG_IGN)
            if self.pending:
                say("Removing only this window's bindings...", flush=True)
                self.cleanup()
        return self.report


def main():
    def stop(*_):
        for s in (signal.SIGHUP, signal.SIGINT, signal.SIGTERM):
            signal.signal(s, signal.SIG_IGN)
        raise KeyboardInterrupt()
    for sig in (signal.SIGHUP, signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, stop)
    with open(Path.home() / ".tital-ci-memory.lock", "a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            say("TITAL-WINDOW already running")
            return 2
        say("Checking GitHub and Google Cloud. Keep Cloud Shell open.", flush=True)
        result = Window().execute()
        say("TITAL-WINDOW", json.dumps(result, sort_keys=True), flush=True)
        return 0 if result["job"] == "success" and all(result["cleanup"].values()) else 2


if __name__ == "__main__":
    sys.exit(main())
