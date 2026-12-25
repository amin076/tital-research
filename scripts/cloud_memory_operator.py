"""One operator-approved synthetic restore. No deployment or service account keys.

Use only on an immutable, reviewed checkout from a normal Cloud Shell.
No Google session credential passes to the verification subprocess.
"""
import http.client
import json
from pathlib import Path
import os
import re
import subprocess
import sys
import time
import uuid

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from cloud_access import inspect, PROJECT, BUCKET, WORKER, DATABASE
import memory_receipt
from memory_receipt import PREFIX as RECEIPT_PREFIX, assess, save_local

NAME = "research-lab-restore"
LABEL = "Tital synthetic restore verifier"
READER = NAME + "@" + PROJECT + ".iam.gserviceaccount.com"
MEMBER = "serviceAccount:" + READER
ROLE = "roles/storage.objectViewer"
TITLE = "TitalSyntheticRestoreOnly"
PREFIX = f"projects/_/buckets/{BUCKET}/objects/science-lab/science-lab-verify-"
RULE = f"resource.type == 'storage.googleapis.com/Object' && resource.name.startsWith('{PREFIX}')"
SCOPES = {WORKER: ("datastore", "devstorage.read_write"), READER: ("devstorage.read_only",)}
CHECKS = ("project", "database", "workerCreate", "workerDatabase", "jobIdentity")
SOURCE = "1cbe8e407772af32a82109989e5f19a91d9bb5998138e24cdcc8a4a84b4854ab"
# 600s token, 230s child timeout and 30s margin.
MAX_WRITER_AGE = 340
PENDING_NAME = ".tital-memory-pending.jsonl"


def gc(*args):
    # No shell, no persistent gcloud config edits, no raw errors in the report.
    return subprocess.run(["gcloud", *args, "--project=" + PROJECT, "--quiet"],
                          capture_output=True, stdin=subprocess.DEVNULL,
                          timeout=80, check=True, text=True).stdout.strip()


def accounts():
    return json.loads(gc("iam", "service-accounts", "list", "--filter=email=" + READER,
                         "--format=json(email,displayName,disabled)"))


def reader_exists():
    rows = accounts()
    if not isinstance(rows, list):
        raise ValueError()
    if not rows:
        return False
    if (len(rows) != 1 or rows[0].get("email") != READER or rows[0].get("disabled")
            or rows[0].get("displayName") != LABEL):
        raise ValueError()
    return True


def has_binding():
    # Never add a second or broader binding to a conflicting identity.
    matches = []
    for target in (("storage", "buckets", "get-iam-policy", "gs://" + BUCKET),
                   ("projects", "get-iam-policy", PROJECT)):
        rows = json.loads(gc(*target, "--format=json"))["bindings"]
        for row in rows:
            if MEMBER in row["members"]:
                matches.append((target[0], row["role"], row.get("condition", {}).get("expression")))
    if matches and matches != [("storage", ROLE, RULE)]:
        raise ValueError()
    return bool(matches)


def issue(email):
    # IAM Credentials generates a 10-minute token with explicit OAuth scopes.
    # No fallback to the operator for either Firestore or Storage.
    scopes = ["https://www.googleapis.com/auth/" + scope for scope in SCOPES[email]]
    access = gc("auth", "print-access-token")
    if not access:
        raise ValueError()
    conn = http.client.HTTPSConnection("iamcredentials.googleapis.com", timeout=25)
    try:
        conn.request("POST", "/v1/projects/-/serviceAccounts/" + email + ":generateAccessToken",
                     json.dumps({"scope": scopes, "lifetime": "600s"}),
                     {"Authorization": "Bearer " + access, "Content-Type": "application/json",
                      "x-goog-user-project": PROJECT})
        result = conn.getresponse()
        if result.status == 403:
            details = json.loads(result.read(65536)).get("error", {})
            if MINT_PERMISSION in details.get("message", "") or any(
                    d.get("metadata", {}).get("permission") == MINT_PERMISSION for d in details.get("details", [])):
                raise PermissionError()
        if result.status == 404:
            raise FileNotFoundError()
        if result.status != 200:
            raise ValueError()
        token = json.loads(result.read(65536))["accessToken"]
        if not isinstance(token, str) or not token or token == access:
            raise ValueError()
        return token
    finally:
        conn.close()


def retry_read(operation):
    # IAM and account creation can propagate asynchronously. Never repeat a write.
    for delay in (0, 3, 7, 15, 30, 45, 60):
        if delay:
            time.sleep(delay)
        try:
            value = operation()
            if value:
                return value
        except (PermissionError, FileNotFoundError, subprocess.CalledProcessError):
            pass
    raise TimeoutError()


def reader_ready(space, token):
    # Probe a nonexistent object in this new namespace. A forbidden read must
    # stop before writing to Firestore. Only the later exact restore is proof.
    name = f"science-lab%2F{space}%2Funwritten-preflight"
    conn = http.client.HTTPSConnection("storage.googleapis.com", timeout=15)
    try:
        conn.request("GET", f"/storage/v1/b/{BUCKET}/o/{name}?fields=generation",
                     headers={"Authorization": "Bearer " + token})
        status = conn.getresponse().status
        if status == 403:
            return False
        if status != 404:
            raise ValueError()
        return True
    finally:
        conn.close()


def run_probe(space, writer, reader):
    if not writer or not reader or reader == writer:
        raise ValueError()
    env = {"PATH": os.environ["PATH"], "GOOGLE_CLOUD_PROJECT": PROJECT, "DATABASE": DATABASE,
           "HOME": "/nonexistent", "GOOGLE_APPLICATION_CREDENTIALS": "/nonexistent/no-fallback.json"}
    result = subprocess.run(["node", "scripts/cloud-memory-session.mjs"], cwd=ROOT, env=env,
                            input=json.dumps(dict(space=space, writer=writer, reader=reader)),
                            text=True, timeout=230, capture_output=True, check=True)
    got = json.loads(result.stdout, object_pairs_hook=memory_receipt.unique)
    expected = dict(workspace=space, readings=1, runs=1, corrections=2, paused=True, restored=True,
                    releaseAuthorized=False, scientificStatus="UNVERIFIED", sourceSHA256=SOURCE)
    if (type(got) is not dict or got.keys() != expected.keys() | {"archiveSHA256", "generation"}
            or any(type(got[k]) is not type(v) or got[k] != v for k, v in expected.items())):
        raise ValueError()
    digest = got["archiveSHA256"]
    generation = got["generation"]
    if (not isinstance(digest, str) or not memory_receipt.HASH.fullmatch(digest)
            or not isinstance(generation, str) or not generation.isascii()
            or not generation.isdigit() or not 1 <= len(generation) <= 25 or generation.startswith("0")):
        raise ValueError()
    return dict(**expected, archiveSHA256=digest, generation=generation)


def reserve_attempt(attempt):
    # Publish an already validated, fsynced 0600 record without replacing a
    # concurrent or interrupted session. A crash after this point means HOLD.
    path = memory_receipt.save_local(RECEIPT_PREFIX + json.dumps(attempt, separators=(",", ":")), SOURCE)
    try:
        os.link(path, path.parent / PENDING_NAME)
    finally:
        path.unlink()
    directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(directory)
    finally:
        os.close(directory)


def retire_attempt(outcome):
    # Never clear another session's record, even after a successful restore.
    pending = Path.home() / PENDING_NAME
    expected = {k: v for k, v in outcome.items() if k not in memory_receipt.RESTORE}
    expected.update(stage="synthetic-restore", live=False)
    line = RECEIPT_PREFIX + json.dumps(expected, separators=(",", ":")) + "\n"
    if pending.is_symlink() or not pending.is_file() or pending.read_bytes() != line.encode("ascii"):
        raise ValueError()
    pending.unlink()


def check_local():
    cmd = ["node", "--input-type=module", "-e",
           "import 'node:sqlite'; import './scripts/cloud-memory-session.mjs';"
           "import {sourceIdentity} from './evaluation/identity.mjs';"
           "console.log((await sourceIdentity('.')).repositorySourceSHA256)"]
    result = subprocess.run(cmd, cwd=ROOT, capture_output=True, timeout=30, text=True, check=True)
    return result.stdout.strip() == SOURCE


def check_reader_identity():
    # Do not attach this role to a previously shared or key-bearing account.
    keys = json.loads(gc("iam", "service-accounts", "keys", "list", "--iam-account=" + READER,
                         "--managed-by=user", "--format=json(name)"))
    policy = json.loads(gc("iam", "service-accounts", "get-iam-policy", READER, "--format=json"))
    if keys != [] or not isinstance(policy, dict) or policy.get("bindings"):
        raise ValueError()
    return True


MINT_ID = "TitalSyntheticMint"
MINT_ROLE = "projects/" + PROJECT + "/roles/" + MINT_ID
MINT_PERMISSION = "iam.serviceAccounts.getAccessToken"


def owner_member():
    # Never authorize another account, service principal, group or indirect role.
    if gc("config", "get-value", "auth/impersonate_service_account") not in ("", "(unset)"):
        raise ValueError()
    email = gc("auth", "list", "--filter=status:ACTIVE", "--format=value(account)")
    if not re.fullmatch(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+", email) or email.endswith("gserviceaccount.com"):
        raise ValueError()
    member = "user:" + email
    rows = json.loads(gc("projects", "get-iam-policy", PROJECT, "--format=json"))["bindings"]
    if not any(b["role"] == "roles/owner" and not b.get("condition") and member in b["members"] for b in rows):
        raise PermissionError()
    return member


def verify_role():
    role = json.loads(gc("iam", "roles", "describe", MINT_ID, "--format=json"))
    if (role.get("name") != MINT_ROLE or role.get("deleted") or role.get("stage") != "GA"
            or role.get("includedPermissions") != [MINT_PERMISSION]):
        raise ValueError()


def ensure_role(report):
    roles = json.loads(gc("iam", "roles", "list", "--format=json(name)"))
    if not any(row.get("name") == MINT_ROLE for row in roles):
        gc("iam", "roles", "create", MINT_ID, "--title=Tital synthetic test token issuance",
           "--permissions=" + MINT_PERMISSION, "--stage=GA")
        report["createdMintRole"] = True
    verify_role()


def timed_issue(email):
    # Include request and grant cleanup latency, but not prior denied attempts.
    started = time.monotonic()
    token = issue(email)
    if not token:
        raise ValueError()
    return token, started


def temporary_issue(email, approve, report, *, reuse_only=False):
    if email not in SCOPES:
        raise ValueError()
    member = owner_member()
    if not approve(email):
        raise PermissionError()
    if owner_member() != member:
        raise ValueError()
    if reuse_only:
        verify_role()
    else:
        ensure_role(report)
    expiry = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 600))
    condition = f"--condition=title=TitalTest{uuid.uuid4().hex},expression=request.time < timestamp('{expiry}')"
    params = (email, "--member=" + member, "--role=" + MINT_ROLE, condition)
    grants = report.setdefault("temporaryDelegation", [])
    entry = dict(target="reader" if email == READER else "writer", expiresUTC=expiry, removed=False)
    grants.append(entry)
    try:
        gc("iam", "service-accounts", "add-iam-policy-binding", *params)
        return retry_read(lambda: timed_issue(email))
    finally:
        # A unique title prevents removal of an operator's existing binding.
        # The time condition also covers cancellation and a lost response.
        gc("iam", "service-accounts", "remove-iam-policy-binding", *params)
        entry["removed"] = True


def delegated(email, approve, report, new=False, *, reuse_only=False):
    try:
        # Retry only a missing, newly created resource. A declined prompt
        # must never be treated as a transient IAM propagation delay.
        for delay in ((0, 3, 7, 15, 30) if new else (0,)):
            if delay:
                time.sleep(delay)
            try:
                return timed_issue(email)
            except FileNotFoundError:
                continue
        raise TimeoutError()
    except PermissionError:
        # The unattended path may never provision delegation.
        if approve is None:
            raise
        return temporary_issue(email, approve, report, reuse_only=reuse_only)


class PromptStopped(Exception):
    """Only a fixed reason goes into the receipt, never the response."""


def ask(label, keyword):
    try:
        answer = input(f"{label} — type {keyword} to approve, or press Enter to stop: ").strip()
    except (EOFError, KeyboardInterrupt) as exc:
        print()
        raise PromptStopped("input-ended" if isinstance(exc, EOFError) else "interrupted") from None
    if answer != keyword:
        raise PromptStopped("empty-response" if not answer else "unrecognized-response")
    return True


def confirm_delegation(email, *, reuse_only=False):
    print("Optional temporary delegation to the signed-in direct project owner for", email)
    print("Reuse existing role containing only" if reuse_only else
          "May create a persistent custom role containing only", MINT_PERMISSION)
    print("The binding is on this one service account. It expires in 10 minutes and is removed after issuance.")
    print("While active, the owner can request credentials with this account's powers. Issued tokens survive removal.")
    print("This test requests a 10-minute token for", ", ".join(SCOPES[email]))
    label = "WRITER (reader approval may follow)" if email == WORKER else "READER (separate approval)"
    return ask(label, "DELEGATE")


def execute(approve, approve_delegation=None, *, resume_reader=False):
    report = dict(stage="target", live=False, releaseAuthorized=False, dataAttempted=False,
                  createdReader=False, addedBinding=False)
    try:
        if any(os.environ.get(k) for k in ("FIRESTORE_EMULATOR_HOST", "STORAGE_EMULATOR_HOST",
                                           "CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE", "CLOUDSDK_AUTH_ACCESS_TOKEN",
                                           "CLOUDSDK_AUTH_ACCESS_TOKEN_FILE", "NODE_OPTIONS", "NODE_PATH",
                                           "TITAL_PRODUCTION", "CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT")):
            return report
        if not check_local():
            report["stage"] = "source-mismatch"
            return report
        checks = inspect()
        if not all(checks.get(k) == "match" for k in CHECKS):
            return report
        report["stage"] = "reader-inventory"
        present = reader_exists()
        bound = has_binding()
        if resume_reader:
            # The partial run created the reader and mint role, but did not
            # attach a bucket binding or attempt data. Never recreate either.
            if not present or bound:
                report["stopReason"] = "reader-state-changed"
                return report
            check_reader_identity()
            verify_role()
        if bound and not present:
            return report
        report["stage"] = "confirmation"
        if not approve(not present, not bound):
            return report
        report["stage"] = "existing-writer-authorization"
        writer_token, issued_at = delegated(WORKER, approve_delegation, report, reuse_only=resume_reader)
        if not present:
            report["stage"] = "create-reader"
            gc("iam", "service-accounts", "create", NAME, "--display-name=" + LABEL)
            report["createdReader"] = True
            retry_read(reader_exists)
        report["stage"] = "reader-identity"
        retry_read(check_reader_identity)
        report["stage"] = "reader-authorization"
        reader_token, _ = delegated(READER, approve_delegation, report, new=not present, reuse_only=resume_reader)
        if reader_token == writer_token:
            return report
        report["stage"] = "reader-policy"
        if resume_reader:
            # Recheck identity and direct grants after both prompts. A
            # concurrent setup may have already started a data operation.
            if not reader_exists() or not check_reader_identity():
                report["stopReason"] = "reader-state-changed"
                return report
        currently_bound = bound or has_binding()
        if resume_reader and currently_bound:
            report["stopReason"] = "reader-state-changed"
            return report
        if time.monotonic() - issued_at > MAX_WRITER_AGE:
            report["stage"] = "insufficient-session-lifetime"
            return report
        if not currently_bound:
            gc("storage", "buckets", "add-iam-policy-binding", "gs://" + BUCKET,
               "--member=" + MEMBER, "--role=" + ROLE, "--condition=title=" + TITLE + ",expression=" + RULE)
            report["addedBinding"] = True
        retry_read(has_binding)
        report["stage"] = "reader-preflight"
        space = "science-lab-verify-" + str(uuid.uuid4())
        retry_read(lambda: reader_ready(space, reader_token))
        if not check_local():
            report["stage"] = "source-mismatch"
            return report
        if time.monotonic() - issued_at > MAX_WRITER_AGE:
            report["stage"] = "insufficient-session-lifetime"
            return report
        attempt = dict(report, stage="synthetic-restore", workspace=space, dataAttempted=True)
        try:
            reserve_attempt(attempt)
        except (OSError, RuntimeError, ValueError):
            print("Cannot reserve private attempt record. Check ~/" + PENDING_NAME +
                  " before any further action. No probe started by this session.", file=sys.stderr)
            return report
        report = attempt
        report.update(run_probe(space, writer_token, reader_token))
        report.update(stage="complete", live=True)
    except PromptStopped as exc:
        report["stopReason"] = exc.args[0]
    except (Exception, KeyboardInterrupt):
        # Never echo IAM policies, identity details, credentials or child stderr.
        pass
    return report


def confirm(create, bind):
    print(f"Project {PROJECT}. Create dedicated reader: {create}. Add restricted read binding: {bind}.")
    print("Reader:", READER, "\nBucket:", BUCKET, "\nRole:", ROLE, "\nCondition:", RULE)
    print("Reader and binding persist. Any temporary delegation is a separate prompt. No keys or release.")
    print("One synthetic Firestore workspace and four new test archives will remain. Cloud fees may apply.")
    print("After confirmation a private copy of the final receipt will be saved under ~/.tital-memory-*.jsonl.")
    print("An interrupted data attempt leaves ~/" + PENDING_NAME + " for review. Do not repeat it.")
    print("If prompted, approve WRITER and READER separately. An empty response stops the check.")
    return ask("SYNTHETIC RESTORE", "VERIFY")


def report_outcome(outcome, confirmed):
    line = RECEIPT_PREFIX + json.dumps(outcome, separators=(",", ":"))
    try:
        report = assess(line, SOURCE)
    except (TypeError, ValueError, KeyError):
        print("Unexpected receipt withheld. Do not repeat the test.", file=sys.stderr)
        return 2
    if confirmed:
        try:
            path = save_local(line, SOURCE)
            print("Private operator receipt saved to ~/" + path.name)
            if report["status"] == "OPERATOR_REPORTED_RESTORE":
                try:
                    retire_attempt(outcome)
                except (OSError, RuntimeError, ValueError):
                    print("Review ~/" + PENDING_NAME + ". Do not repeat the test.", file=sys.stderr)
        except (OSError, RuntimeError):
            # An unavailable home directory must never trigger another data operation.
            print("Private receipt unavailable. Retain the final line. Do not repeat the test.", file=sys.stderr)
    print(line)
    return 0 if report["status"] == "OPERATOR_REPORTED_RESTORE" else 2


def main(resume_reader=False):
    confirmed = False
    if os.path.lexists(Path.home() / PENDING_NAME):
        print("Review the outstanding private attempt in ~/" + PENDING_NAME +
              ". Do not repeat the test.", file=sys.stderr)
        return 2

    def consent(create, bind):
        nonlocal confirmed
        confirmed = confirm(create, bind)
        return confirmed

    if resume_reader:
        print("Resume before the first data attempt. Existing unbound reader and exact mint role required.")
        outcome = execute(consent, lambda email: confirm_delegation(email, reuse_only=True), resume_reader=True)
    else:
        outcome = execute(consent, confirm_delegation)
    return report_outcome(outcome, confirmed)


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--resume-reader"]) or not sys.stdin.isatty():
        sys.exit("Interactive Cloud Shell required")
    sys.exit(main(resume_reader=bool(sys.argv[1:])))
