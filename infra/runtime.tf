variable "image" {
  type    = string
  default = ""
  validation {
    condition     = var.image == "" || can(regex("^australia-southeast1-docker.pkg.dev/tital-research-234612f6c9/research/director@sha256:[a-f0-9]{64}$", var.image))
    error_message = "Supply an immutable research image digest."
  }
}
variable "paused" {
  type    = bool
  default = true
}
resource "google_cloud_run_v2_job" "worker" {
  name                = local.job
  location            = local.region
  deletion_protection = true
  template {
    task_count  = 1
    parallelism = 1
    template {
      service_account = google_service_account.identity["research-worker"].email
      timeout         = "180s"
      max_retries     = 0
      containers {
        image = var.image
        resources { limits = { cpu = "1", memory = "512Mi" } }
        env {
          name  = "PROJECT_ID"
          value = local.project
        }
        env {
          name  = "DOC_BUCKET"
          value = google_storage_bucket.documents.name
        }
        env {
          name  = "DATABASE"
          value = google_firestore_database.memory.name
        }
        env {
          name = "INTEGRITY_KEY"
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.integrity.secret_id
              version = "1"
            }
          }
        }
      }
    }
  }
  depends_on = [google_secret_manager_secret_iam_member.read, google_project_iam_member.memory, google_storage_bucket_iam_member.documents]
  lifecycle {
    ignore_changes = [template[0].template[0].containers[0].image, client, client_version]
    precondition {
      condition     = var.image != ""
      error_message = "Bootstrap must build the worker first."
    }
  }
}
resource "google_cloud_run_v2_job_iam_member" "job" {
  for_each = { "research-timer" = "roles/run.invoker", "research-cd" = "roles/run.developer" }
  location = local.region
  name     = google_cloud_run_v2_job.worker.name
  role     = each.value
  member   = "serviceAccount:${google_service_account.identity[each.key].email}"
}
resource "google_cloud_scheduler_job" "timer" {
  region    = local.region
  name      = "research-v2-cycle"
  paused    = var.paused
  schedule  = "*/5 * * * *"
  time_zone = "Etc/UTC"
  retry_config { retry_count = 0 }
  http_target {
    http_method = "POST"
    uri         = "https://run.googleapis.com/v2/projects/${local.project}/locations/${local.region}/jobs/${local.job}:run"
    body        = base64encode("{}")
    headers     = { "Content-Type" = "application/json" }
    oauth_token { service_account_email = google_service_account.identity["research-timer"].email }
  }
  depends_on = [google_cloud_run_v2_job_iam_member.job]
}
