terraform {
  backend "azurerm" {
    resource_group_name  = "rg-eldov-tfstate"
    storage_account_name = "steldovtfstatecn01"
    container_name       = "tfstate"
    key                  = "eldov-bidos/dev.tfstate"

  }
}