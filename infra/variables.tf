variable "subscription_id" {
  description = "Azure Subscription to deploy into"
  type        = string

}

variable "location" {
  description = "Azure region"
  type        = string
  default     = "canadacentral"

}

variable "project" {
  description = "Short project name used in resource names"
  type        = string
  default     = "eldov"

}

variable "environment" {
  description = "Environment name: dev, staging or prod"
  type        = string
  default     = "dev"

}

variable "unique_suffix" {
  description = "Short lowercase suffix to make global names unique"
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9]{3,6}$", var.unique_suffix))
    error_message = "Use 3-6 lowercase letters or numbers."
  }
}

variable "app_image_tag" {
  description = "Docker image tag to deploy"
  type        = string
  default     = "v1"
}

variable "github_repository" {
  description = "GitHub repo allowed to deploy, as owner/name"
  type        = string
  default     = "chrisnwozor@61786490/eldov-bidos@1316931341"
}

variable "admin_ip_address" {
  description = "Your public IP, allowed through the database firewall"
  type        = string
}

variable "google_client_id" {
  description = "Google OAuth client ID"
  type        = string
}

variable "google_client_secret" {
  description = "Google OAuth client secret"
  type        = string
  sensitive   = true
}

variable "allowed_emails" {
  description = "Google accounts allowed to sign in"
  type        = list(string)
}

variable "app_public_url" {
  description = "Public HTTPS URL of the app, used by Auth.js"
  type        = string
}

variable "admin_emails" {
  description = "Users who can open the Administration area"
  type        = list(string)
}

variable "alert_recipients" {
  description = "Who receives the daily expiry email"
  type        = list(string)
}