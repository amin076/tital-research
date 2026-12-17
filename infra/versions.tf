terraform {
  backend "gcs" {}
  required_version = ">=1.10, <2.0"
  required_providers {
    google      = { source = "hashicorp/google", version = "6.49.2" }
    google-beta = { source = "hashicorp/google-beta", version = "6.49.2" }
  }
}
