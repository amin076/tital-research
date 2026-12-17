resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "research-github"
  depends_on                = [google_project_service.api]
}
resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "actions"
  attribute_mapping = {
    "google.subject"          = "assertion.sub"
    "attribute.repository_id" = "assertion.repository_id"
  }
  attribute_condition = join(" && ", [
    "assertion.repository_owner_id == '20358000'",
    "assertion.repository_id == '1499053432'",
    "assertion.ref == 'refs/heads/main'",
    "assertion.workflow_ref == 'amin076/tital-research/.github/workflows/release.yml@refs/heads/main'",
    "assertion.event_name in ['push','workflow_dispatch']"
  ])
  oidc { issuer_uri = "https://token.actions.githubusercontent.com" }
}
resource "google_service_account_iam_member" "trust" {
  service_account_id = google_service_account.identity["research-cd"].name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository_id/1499053432"
  depends_on         = [google_iam_workload_identity_pool_provider.github]
}
resource "google_service_account_iam_member" "act" {
  service_account_id = google_service_account.identity["research-worker"].name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.identity["research-cd"].email}"
}
resource "google_artifact_registry_repository_iam_member" "push" {
  location   = local.region
  repository = google_artifact_registry_repository.images.repository_id
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${google_service_account.identity["research-cd"].email}"
}
resource "google_project_iam_member" "release" {
  for_each = toset(["roles/firebasehosting.admin", "roles/serviceusage.serviceUsageConsumer", "roles/logging.viewer", "roles/run.viewer"])
  project  = local.project
  role     = each.key
  member   = "serviceAccount:${google_service_account.identity["research-cd"].email}"
}
output "provider_name" { value = google_iam_workload_identity_pool_provider.github.name }
