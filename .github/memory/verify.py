"""One fixed CI restore. No IAM changes, private keys, deployment or provider calls."""
import hashlib
import http.client
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import uuid

ROOT = Path.cwd() / "probe"
PIN = "8edcf8e95f86663d7bbd1dc863aa74c2ccf43763"
SOURCE = "1cbe8e407772af32a82109989e5f19a91d9bb5998138e24cdcc8a4a84b4854ab"
sys.path.insert(0, str(ROOT / "scripts"))
import cloud_memory_operator as operator

# Separate dispatches share one protected workspace. The Firestore lease
# and init's existing-workspace refusal cover a race after the preflight.
SPACE = "science-lab-verify-" + str(uuid.UUID(bytes=hashlib.sha256(
    ("tital-github-memory-v1/" + PIN).encode()).digest()[:16], version=4))


def check_checkout():
    return (subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT,
                                    text=True).strip() == PIN and
            operator.SOURCE == SOURCE and operator.check_local())


def request(host, path, token, data=None):
    conn = http.client.HTTPSConnection(host, timeout=25)
    try:
        headers = {"Authorization": "Bearer " + token, "Content-Type": "application/json"}
        if data is not None:
            headers["x-goog-user-project"] = operator.PROJECT
        conn.request("GET" if data is None else "POST", path,
                     body=None if data is None else json.dumps(data), headers=headers)
        response = conn.getresponse()
        # Do not read an existing document or reflect service errors in CI.
        return response.status, response.read(65536) if data is not None else b""
    finally:
        conn.close()


def scoped_token(access, email):
    scopes = ["https://www.googleapis.com/auth/" + s for s in operator.SCOPES[email]]
    code, raw = request("iamcredentials.googleapis.com",
                        "/v1/projects/-/serviceAccounts/" + email + ":generateAccessToken",
                        access, {"scope": scopes, "lifetime": "600s"})
    if code == 403:
        if operator.MINT_PERMISSION.encode() in raw:
            return "getAccessToken-denied", None
        if b"SERVICE_DISABLED" in raw:
            return "api-disabled", None
    if code != 200:
        return "http-" + str(code), None
    value = json.loads(raw)["accessToken"]
    if not isinstance(value, str) or len(value) < 10 or value == access:
        raise ValueError()
    return "authorized", value


def verify(access):
    result = dict(stage="source", live=False, dataAttempted=False, releaseAuthorized=False,
                  scientificStatus="UNVERIFIED", sourceSHA256=SOURCE, iamChanged=False)
    try:
        if not access or not check_checkout():
            return result
        result["stage"] = "identity"
        started = time.monotonic()
        result["writer"], writer = scoped_token(access, operator.WORKER)
        result["reader"], reader = scoped_token(access, operator.READER)
        if not writer or not reader or writer == reader:
            return result
        result["stage"] = "reader-preflight"
        if not operator.reader_ready(SPACE, reader):
            result["reader"] = "storage-read-denied"
            return result
        result["stage"] = "workspace-preflight"
        path = ("/v1/projects/" + operator.PROJECT + "/databases/" + operator.DATABASE +
                "/documents/generalDirectors/" + SPACE + "?mask.fieldPaths=owner")
        code, _ = request("firestore.googleapis.com", path, writer)
        if code != 404:
            result["workspace"] = "already-exists" if code == 200 else "http-" + str(code)
            return result
        if time.monotonic() - started > operator.MAX_WRITER_AGE:
            result["stage"] = "insufficient-session-lifetime"
            return result
        result.update(stage="synthetic-restore", dataAttempted=True)
        print("TITAL-CI-START " + json.dumps(result, sort_keys=True), flush=True)
        receipt = operator.run_probe(SPACE, writer, reader)
        # run_probe checks the full child schema, source, exact workspace,
        # generation and archive digest. Keep private details off public logs.
        for key in ("runs", "readings", "corrections", "paused", "restored"):
            result[key] = receipt[key]
        result["receiptSHA256"] = hashlib.sha256(
            json.dumps(receipt, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        result.update(stage="complete", live=True)
    except Exception:
        # Child stderr and API errors can contain credentials and document IDs.
        result["error"] = "verification-incomplete"
    return result


def main():
    access = os.environ.pop("CI_RELEASE_TOKEN", "")
    for key in ("ACTIONS_ID_TOKEN_REQUEST_TOKEN", "ACTIONS_ID_TOKEN_REQUEST_URL"):
        os.environ.pop(key, None)
    if (os.environ.get("GITHUB_REPOSITORY_ID") != "1499053432" or
            os.environ.get("GITHUB_WORKFLOW_REF") !=
            "amin076/tital-research/.github/workflows/release.yml@refs/heads/main" or
            os.environ.get("GITHUB_RUN_ATTEMPT") != "1" or
            os.environ.get("GITHUB_EVENT_NAME") not in ("push", "workflow_dispatch")):
        return 2
    summary = verify(access)
    line = "TITAL-CI-MEMORY " + json.dumps(summary, sort_keys=True, separators=(",", ":"))
    print(line, flush=True)
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as stream:
        stream.write("### Synthetic cloud memory\n\n    " + line + "\n")
    return 0 if summary["live"] else 2


if __name__ == "__main__":
    sys.exit(main())
