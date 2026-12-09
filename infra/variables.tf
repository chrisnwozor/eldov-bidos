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