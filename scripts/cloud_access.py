"""Read Tital deployment and storage configuration. Print fixed labels only.

Run in a normal authenticated Google Cloud Shell with python3 -I -S.
No API activation, token export, model, data read, role edit or deployment.
An IAM binding is evidence of configuration, not an effective permission test.
"""
import json
import subprocess

PROJECT = "tital-research-234612f6c9"
NUMBER = "891170111945"
REGION = "australia-southeast1"
DATABASE = "research-memory"
BUCKET = PROJECT + "-documents-v2"
WORKER = "research-worker@" + PROJECT + ".iam.gserviceaccount.com"
DEPLOY = "research-cd@" + PROJECT + ".iam.gserviceaccount.com"
PROVIDER = "projects/" + NUMBER + "/locations/global/workloadIdentityPools/research-github"
REPO = "amin076/tital-research"
EXPECTED_CONDITION = " && ".join([
    "assertion.repository_owner_id == '20358000'",
    "assertion.repository_id == '1499053432'",
    "assertion.ref == 'refs/heads/main'",
    f"assertion.workflow_ref == '{REPO}/.github/workflows/release.yml@refs/heads/main'",
    "assertion.event_name in ['push','workflow_dispatch']",
])


def describe(*args, projection="json"):
    # Suppress stderr too. A CLI failure may include an account or policy text.
    try:
        result = subprocess.run(
            ["gcloud", *args, "--project=" + PROJECT, "--quiet", "--format=" + projection],
            timeout=45, check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            encoding="utf-8", stdin=subprocess.DEVNULL)
        if projection.startswith("value("):
            return result.stdout.strip() or None
        body = json.loads(result.stdout)
        return body if isinstance(body, dict) else None
    except (OSError, subprocess.SubprocessError, ValueError):
        return None


def check(value, expected):
    if value is None:
        return "unknown"
    return "match" if value == expected else "review"


def binding(policy, role, member, expression=None):
    if not policy or not isinstance(policy.get("bindings"), list):
        return "unknown"
    for row in policy["bindings"]:
        if row["role"] == role and member in row.get("members", []):
            condition = row.get("condition")
            if (condition or {}).get("expression") == expression:
                return "match"
    return "review"


def reader_hint(bucket, project):
    # Avoid publishing any principal, including those in policy conditions.
    # Detect only standard viewer bindings, not inherited or custom roles.
    omit = {"serviceAccount:" + address for address in (WORKER, DEPLOY,
            "research-timer@" + PROJECT + ".iam.gserviceaccount.com")}
    for scope, policy in (("bucket", bucket), ("project", project)):
        rows = (policy or {}).get("bindings")
        if not isinstance(rows, list):
            continue
        for row in rows:
            if row["role"] != "roles/storage.objectViewer":
                continue
            if any(m.startswith("serviceAccount:") and m not in omit for m in row.get("members", [])):
                return scope + ("-conditional" if row.get("condition") else "-unconditional")
    if not all(isinstance((p or {}).get("bindings"), list) for p in (bucket, project)):
        return "unknown"
    return "not-seen"


def inspect(read=describe):
    number = read("projects", "describe", PROJECT, projection="value(projectNumber)")
    report = {"project": check(number, NUMBER), "liveTest": "not-run"}
    if number != NUMBER:
        return report
    provider = read("iam", "workload-identity-pools", "providers", "describe", "actions",
                    "--location=global", "--workload-identity-pool=research-github")
    report["releaseProvider"] = "unknown"
    if provider:
        correct = (provider.get("state") == "ACTIVE" and not provider.get("disabled")
                   and provider.get("oidc", {}).get("issuerUri") == "https://token.actions.githubusercontent.com"
                   and provider.get("attributeMapping", {}).get("attribute.repository_id") == "assertion.repository_id"
                   and provider.get("attributeCondition") == EXPECTED_CONDITION)
        report["releaseProvider"] = check(correct, True)
    trust = read("iam", "service-accounts", "get-iam-policy", DEPLOY)
    report["releaseTrust"] = binding(trust, "roles/iam.workloadIdentityUser",
                                     "principalSet://iam.googleapis.com/" + PROVIDER +
                                     "/attribute.repository_id/1499053432")
    # Project the service identity alone, never print container settings.
    job = read("run", "jobs", "describe", "research-v2", "--region=" + REGION,
               projection="value(spec.template.spec.template.spec.serviceAccountName,template.template.serviceAccount)")
    report["jobIdentity"] = check(job, WORKER)
    db = read("firestore", "databases", "describe", "--database=" + DATABASE)
    report["database"] = check(db and (db.get("locationId"), db.get("type")), (REGION, "FIRESTORE_NATIVE"))
    project = read("projects", "get-iam-policy", PROJECT)
    bucket = read("storage", "buckets", "get-iam-policy", "gs://" + BUCKET)
    path = f"projects/{PROJECT}/databases/{DATABASE}"
    report["workerDatabase"] = binding(project, "roles/datastore.user", "serviceAccount:" + WORKER,
                                       f"resource.name == '{path}' || resource.name.startsWith('{path}/')")
    report["workerCreate"] = binding(bucket, "roles/storage.objectCreator", "serviceAccount:" + WORKER)
    report["otherViewerBinding"] = reader_hint(bucket, project)
    return report


if __name__ == "__main__":
    try:
        summary = inspect()
    except Exception:
        summary = {"inspection": "unexpected-response", "liveTest": "not-run"}
    print("TITAL-CHECK " + json.dumps(summary, separators=(",", ":")))
