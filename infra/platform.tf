locals {
  project  = "tital-research-234612f6c9"
  region   = "australia-southeast1"
  job      = "research-v2"
  registry = "research"
  site     = "${local.project}-ui"
  api      = toset(["iam", "iamcredentials", "sts", "serviceusage", "cloudresourcemanager", "artifactregistry", "cloudbuild", "run", "firestore", "firebase", "firebasehosting", "storage", "cloudscheduler", "secretmanager", "monitoring", "logging", "billingbudgets"])
}
provider "google" {
  project = local.project
  region  = local.region
}
provider "google-beta" {
  project = local.project
  region  = local.region
}
data "google_project" "current" {
  project_id = local.project
}
resource "google_project_service" "api" {
  for_each           = local.api
  project            = local.project
  service            = "${each.key}.googleapis.com"
  disable_on_destroy = false
}
resource "google_service_account" "identity" {
  for_each   = toset(["research-cd", "research-worker", "research-timer"])
  account_id = each.key
  depends_on = [google_project_service.api]
}
resource "google_artifact_registry_repository" "images" {
  location               = local.region
  repository_id          = local.registry
  format                 = "DOCKER"
  cleanup_policy_dry_run = true
  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions { keep_count = 5 }
  }
  depends_on = [google_project_service.api]
}
resource "google_firebase_project" "app" {
  provider   = google-beta
  project    = local.project
  depends_on = [google_project_service.api]
}
resource "google_firebase_hosting_site" "ui" {
  provider = google-beta
  project  = google_firebase_project.app.project
  site_id  = local.site
}
resource "google_firestore_database" "memory" {
  project                 = google_firebase_project.app.project
  name                    = "research-memory"
  location_id             = local.region
  type                    = "FIRESTORE_NATIVE"
  delete_protection_state = "DELETE_PROTECTION_ENABLED"
  lifecycle { prevent_destroy = true }
}
resource "google_storage_bucket" "documents" {
  name                        = "${local.project}-documents-v2"
  location                    = local.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  lifecycle { prevent_destroy = true }
  depends_on = [google_project_service.api]
}
resource "google_secret_manager_secret" "integrity" {
  secret_id = "research-integrity"
  replication {
    auto {}
  }
  depends_on = [google_project_service.api]
  lifecycle { prevent_destroy = true }
}
resource "google_secret_manager_secret_iam_member" "read" {
  secret_id = google_secret_manager_secret.integrity.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.identity["research-worker"].email}"
}
resource "google_storage_bucket_iam_member" "documents" {
  bucket = google_storage_bucket.documents.name
  role   = "roles/storage.objectCreator"
  member = "serviceAccount:${google_service_account.identity["research-worker"].email}"
}
resource "google_project_iam_member" "memory" {
  project = local.project
  role    = "roles/datastore.user"
  member  = "serviceAccount:${google_service_account.identity["research-worker"].email}"
  condition {
    title      = "OnlyResearchMemory"
    expression = "resource.name == 'projects/${local.project}/databases/research-memory' || resource.name.startsWith('projects/${local.project}/databases/research-memory/')"
  }
  depends_on = [google_firestore_database.memory]
}
