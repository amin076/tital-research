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
run "lab_opt_in" {
  command = plan
  assert {
    condition     = length(google_cloud_run_v2_job.science_lab) == 0 && length(google_cloud_scheduler_job.science_lab) == 0
    error_message = "Ordinary plans must not provision the lab."
  }
}
run "lab_is_paused" {
  command = plan
  variables { science_lab = true }
  assert {
    condition     = google_cloud_scheduler_job.science_lab[0].paused && google_cloud_run_v2_job.science_lab[0].template[0].template[0].containers[0].args[0] == "science-tick"
    error_message = "Lab requires an isolated synthetic entry point and paused timer."
  }
}
