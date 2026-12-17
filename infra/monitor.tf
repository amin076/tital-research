variable "email" { type = string }
variable "budget" {
  type = number
  validation {
    condition     = var.budget >= 1 && var.budget == floor(var.budget)
    error_message = "Enter a positive whole amount in billing currency."
  }
}
variable "currency" {
  type = string
  validation {
    condition     = can(regex("^[A-Z]{3}$", var.currency))
    error_message = "Enter a three-letter billing currency."
  }
}
resource "google_monitoring_notification_channel" "email" {
  display_name = "Research operations"
  type         = "email"
  labels       = { email_address = var.email }
  depends_on   = [google_project_service.api]
}
# Account-scoped budgets need an explicit consumer project with user ADC.
provider "google" {
  alias                 = "budgets"
  project               = local.project
  billing_project       = local.project
  user_project_override = true
}
resource "google_billing_budget" "monthly" {
  provider        = google.budgets
  billing_account = data.google_project.current.billing_account
  display_name    = "Tital Research monthly usage"
  budget_filter {
    projects        = ["projects/${data.google_project.current.number}"]
    calendar_period = "MONTH"
  }
  amount {
    specified_amount {
      currency_code = var.currency
      units         = tostring(var.budget)
    }
  }
  dynamic "threshold_rules" {
    for_each = [0.5, 0.8, 1.0]
    content { threshold_percent = threshold_rules.value }
  }
  all_updates_rule {
    monitoring_notification_channels = [google_monitoring_notification_channel.email.name]
  }
}
resource "google_monitoring_alert_policy" "failed" {
  display_name = "Research worker failure"
  combiner     = "OR"
  conditions {
    display_name = "Failed executions"
    condition_threshold {
      filter          = "resource.type = \"cloud_run_job\" AND resource.labels.job_name = \"${local.job}\" AND metric.type = \"run.googleapis.com/job/completed_execution_count\" AND metric.labels.result = \"failed\""
      comparison      = "COMPARISON_GT"
      threshold_value = 0
      duration        = "0s"
      aggregations {
        alignment_period   = "300s"
        per_series_aligner = "ALIGN_SUM"
      }
    }
  }
  notification_channels = [google_monitoring_notification_channel.email.name]
}

resource "google_monitoring_alert_policy" "silent" {
  display_name = "No research execution for 20 minutes"
  combiner     = "OR"
  conditions {
    display_name = "Missing completion signal"
    condition_absent {
      filter   = "resource.type = \"cloud_run_job\" AND resource.labels.job_name = \"${local.job}\" AND metric.type = \"run.googleapis.com/job/completed_execution_count\""
      duration = "1200s"
      aggregations {
        alignment_period     = "300s"
        per_series_aligner   = "ALIGN_SUM"
        cross_series_reducer = "REDUCE_SUM"
      }
    }
  }
  notification_channels = [google_monitoring_notification_channel.email.name]
}
