# The synthetic lab has a separate entry point and a separate paused timer.
# An ordinary apply creates neither resource. No paid-provider secrets.
variable "science_lab" {
  type    = bool
  default = false
}
variable "science_lab_paused" {
  type    = bool
  default = true
}
resource "google_cloud_run_v2_job" "science_lab" {
  count               = var.science_lab ? 1 : 0
  name                = "tital-science-lab"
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
        args  = ["science-tick"]
        resources { limits = { cpu = "1", memory = "512Mi" } }
        env {
          name  = "PROJECT_ID"
          value = local.project
        }
        env {
          name  = "DATABASE"
          value = google_firestore_database.memory.name
        }
        env {
          name  = "DOC_BUCKET"
          value = google_storage_bucket.documents.name
        }
        env {
          name  = "TITAL_SCIENCE_WORKSPACE"
          value = "science-lab-synthetic"
        }
      }
    }
  }
  depends_on = [google_project_iam_member.memory, google_storage_bucket_iam_member.documents]
}
resource "google_cloud_run_v2_job_iam_member" "science_timer" {
  count    = var.science_lab ? 1 : 0
  location = local.region
  name     = google_cloud_run_v2_job.science_lab[0].name
  role     = "roles/run.invoker"
  member   = "serviceAccount:${google_service_account.identity["research-timer"].email}"
}
resource "google_cloud_scheduler_job" "science_lab" {
  count     = var.science_lab ? 1 : 0
  name      = "tital-science-lab-cycle"
  region    = local.region
  paused    = var.science_lab_paused
  schedule  = "*/5 * * * *"
  time_zone = "Etc/UTC"
  retry_config { retry_count = 0 }
  http_target {
    http_method = "POST"
    uri         = "https://run.googleapis.com/v2/projects/${local.project}/locations/${local.region}/jobs/${google_cloud_run_v2_job.science_lab[0].name}:run"
    body        = base64encode("{}")
    headers     = { "Content-Type" = "application/json" }
    oauth_token { service_account_email = google_service_account.identity["research-timer"].email }
  }
  depends_on = [google_cloud_run_v2_job_iam_member.science_timer]
}
