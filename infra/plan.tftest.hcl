mock_provider "google" {
  mock_data "google_project" {
    defaults = {
      number          = "891170111945"
      billing_account = "AAAAAA-BBBBBB-CCCCCC"
    }
  }
}
mock_provider "google" { alias = "budgets" }
mock_provider "google-beta" {}
variables {
  email    = "test@example.org"
  currency = "AUD"
  budget   = 10
  image    = "australia-southeast1-docker.pkg.dev/tital-research-234612f6c9/research/director@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
}
run "safe_defaults" {
  command = plan
  assert {
    condition     = google_cloud_scheduler_job.timer.paused && google_cloud_run_v2_job.worker.template[0].task_count == 1
    error_message = "The initial plan must keep scheduling paused and have one worker."
  }
  assert {
    condition     = google_storage_bucket.documents.public_access_prevention == "enforced" && google_firestore_database.memory.delete_protection_state == "DELETE_PROTECTION_ENABLED"
    error_message = "Storage guards missing."
  }
}
