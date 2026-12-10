locals {
  name_suffix = "${var.project}-${var.environment}"


  tags = {
    project     = var.project
    environment = var.environment
    managed_by  = "terraform"
  }
}

resource "azurerm_resource_group" "main" {
  name     = "rg-${local.name_suffix}"
  location = var.location
  tags     = local.tags

}

resource "azurerm_log_analytics_workspace" "main" {
  name                = "log-${local.name_suffix}"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  sku                 = "PerGB2018"
  retention_in_days   = 30
  tags                = local.tags
}

resource "azurerm_container_registry" "main" {
  name                = "acr${var.project}${var.environment}${var.unique_suffix}"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  sku                 = "Basic"
  admin_enabled       = false
  tags                = local.tags
}

resource "azurerm_container_app_environment" "main" {
  name                       = "cae-${local.name_suffix}-wp"
  location                   = azurerm_resource_group.main.location
  resource_group_name        = azurerm_resource_group.main.name
  log_analytics_workspace_id = azurerm_log_analytics_workspace.main.id
  tags                       = local.tags

  workload_profile {
    name                  = "Consumption"
    workload_profile_type = "Consumption"
  }
}

resource "azurerm_user_assigned_identity" "app" {
  name                = "id-${local.name_suffix}-app"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = local.tags
}

resource "azurerm_role_assignment" "app_acr_pull" {
  scope                = azurerm_container_registry.main.id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_user_assigned_identity.app.principal_id
}

resource "azurerm_container_app" "web" {
  name                         = "ca-${local.name_suffix}-web"
  container_app_environment_id = azurerm_container_app_environment.main.id
  resource_group_name          = azurerm_resource_group.main.name
  revision_mode                = "Single"
  workload_profile_name        = "Consumption"
  tags                         = local.tags

  identity {
    type         = "UserAssigned"
    identity_ids = [azurerm_user_assigned_identity.app.id]
  }

  registry {
    server   = azurerm_container_registry.main.login_server
    identity = azurerm_user_assigned_identity.app.id
  }
  secret {
    name  = "database-url"
    value = azurerm_key_vault_secret.database_url.value
  }
  secret {
    name  = "auth-secret"
    value = azurerm_key_vault_secret.auth_secret.value
  }

  secret {
    name  = "google-client-secret"
    value = azurerm_key_vault_secret.google_client_secret.value
  }

  ingress {
    external_enabled = true
    target_port      = 3000

    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }

  template {
    min_replicas = 0
    max_replicas = 1

    container {
      name   = "web"
      image  = "${azurerm_container_registry.main.login_server}/eldov-bidos:${var.app_image_tag}"
      cpu    = 0.25
      memory = "0.5Gi"

      env {
        name        = "DATABASE_URL"
        secret_name = "database-url"
      }

      env {
        name  = "DATABASE_SSL"
        value = "true"
      }

      env {
        name  = "RUN_MIGRATIONS_ON_START"
        value = "true"
      }
      env {
        name        = "AUTH_SECRET"
        secret_name = "auth-secret"
      }

      env {
        name        = "AUTH_GOOGLE_SECRET"
        secret_name = "google-client-secret"
      }

      env {
        name  = "AUTH_GOOGLE_ID"
        value = var.google_client_id
      }

      env {
        name  = "AUTH_TRUST_HOST"
        value = "true"
      }

      env {
        name  = "ALLOWED_EMAILS"
        value = join(",", var.allowed_emails)
      }
      env {
        name  = "AUTH_URL"
        value = var.app_public_url
      }
    }
  }

  lifecycle {
    ignore_changes = [
      template[0].container[0].image,
      ingress[0].transport,
      ingress[0].traffic_weight,
      template[0].http_scale_rule,
      template[0].cooldown_period_in_seconds,
      template[0].polling_interval_in_seconds,
    ]
  }

  depends_on = [
    azurerm_role_assignment.app_acr_pull,
    azurerm_role_assignment.app_kv_secrets_user,
  ]
}

data "azurerm_client_config" "current" {}

# Identity that GitHub Actions logs in as
resource "azurerm_user_assigned_identity" "github_deploy" {
  name                = "id-${local.name_suffix}-github"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = local.tags
}

# Trust GitHub tokens, but only from the main branch of this repo
resource "azurerm_federated_identity_credential" "github_main" {
  name                      = "github-main"
  user_assigned_identity_id = azurerm_user_assigned_identity.github_deploy.id
  audience                  = ["api://AzureADTokenExchange"]
  issuer                    = "https://token.actions.githubusercontent.com"
  subject                   = "repo:${var.github_repository}:ref:refs/heads/main"
}

# Allow it to push images to the registry
resource "azurerm_role_assignment" "github_acr_push" {
  scope                = azurerm_container_registry.main.id
  role_definition_name = "AcrPush"
  principal_id         = azurerm_user_assigned_identity.github_deploy.principal_id
}

# Allow it to update only this container app
resource "azurerm_role_assignment" "github_app_contributor" {
  scope                = azurerm_container_app.web.id
  role_definition_name = "Contributor"
  principal_id         = azurerm_user_assigned_identity.github_deploy.principal_id
}

# ---------- Database ----------
resource "random_password" "db" {
  length  = 32
  special = false
}

resource "azurerm_postgresql_flexible_server" "main" {
  name                          = "psql-${local.name_suffix}-${var.unique_suffix}"
  resource_group_name           = azurerm_resource_group.main.name
  location                      = azurerm_resource_group.main.location
  version                       = "16"
  sku_name                      = "B_Standard_B1ms"
  storage_mb                    = 32768
  backup_retention_days         = 7
  public_network_access_enabled = true
  administrator_login           = "eldovadmin"
  administrator_password        = random_password.db.result
  tags                          = local.tags

  authentication {
    password_auth_enabled = true
  }

  lifecycle {
    ignore_changes = [zone]
  }
}

resource "azurerm_postgresql_flexible_server_database" "app" {
  name      = "eldov"
  server_id = azurerm_postgresql_flexible_server.main.id
  charset   = "UTF8"
  collation = "en_US.utf8"
}

resource "azurerm_postgresql_flexible_server_firewall_rule" "azure_services" {
  name             = "allow-azure-services"
  server_id        = azurerm_postgresql_flexible_server.main.id
  start_ip_address = "0.0.0.0"
  end_ip_address   = "0.0.0.0"
}

resource "azurerm_postgresql_flexible_server_firewall_rule" "admin" {
  name             = "allow-admin-ip"
  server_id        = azurerm_postgresql_flexible_server.main.id
  start_ip_address = var.admin_ip_address
  end_ip_address   = var.admin_ip_address
}

# ---------- Key Vault ----------
resource "azurerm_key_vault" "main" {
  name                       = "kv-${local.name_suffix}-${var.unique_suffix}"
  location                   = azurerm_resource_group.main.location
  resource_group_name        = azurerm_resource_group.main.name
  tenant_id                  = data.azurerm_client_config.current.tenant_id
  sku_name                   = "standard"
  rbac_authorization_enabled = true
  soft_delete_retention_days = 7
  purge_protection_enabled   = false
  tags                       = local.tags
}

# You (running Terraform) can write secrets
resource "azurerm_role_assignment" "me_kv_secrets_officer" {
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets Officer"
  principal_id         = data.azurerm_client_config.current.object_id
}

# The app can only read secrets
resource "azurerm_role_assignment" "app_kv_secrets_user" {
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = azurerm_user_assigned_identity.app.principal_id
}

resource "azurerm_key_vault_secret" "database_url" {
  name         = "database-url"
  key_vault_id = azurerm_key_vault.main.id
  value        = "postgres://eldovadmin:${random_password.db.result}@${azurerm_postgresql_flexible_server.main.fqdn}:5432/${azurerm_postgresql_flexible_server_database.app.name}"

  depends_on = [azurerm_role_assignment.me_kv_secrets_officer]
}

# ---------- Auth ----------
resource "random_password" "auth_secret" {
  length  = 48
  special = false
}

resource "azurerm_key_vault_secret" "auth_secret" {
  name         = "auth-secret"
  key_vault_id = azurerm_key_vault.main.id
  value        = random_password.auth_secret.result
  depends_on   = [azurerm_role_assignment.me_kv_secrets_officer]
}

resource "azurerm_key_vault_secret" "google_client_secret" {
  name         = "google-client-secret"
  key_vault_id = azurerm_key_vault.main.id
  value        = var.google_client_secret
  depends_on   = [azurerm_role_assignment.me_kv_secrets_officer]
}

# ---------- Email (Azure Communication Services) ----------
resource "azurerm_email_communication_service" "main" {
  name                = "ecs-${local.name_suffix}-${var.unique_suffix}"
  resource_group_name = azurerm_resource_group.main.name
  data_location       = "United States"
  tags                = local.tags
}

resource "azurerm_email_communication_service_domain" "azure" {
  name              = "AzureManagedDomain"
  email_service_id  = azurerm_email_communication_service.main.id
  domain_management = "AzureManaged"
  tags              = local.tags
}

resource "azurerm_communication_service" "main" {
  name                = "acs-${local.name_suffix}-${var.unique_suffix}"
  resource_group_name = azurerm_resource_group.main.name
  data_location       = "United States"
  tags                = local.tags
}

resource "azurerm_communication_service_email_domain_association" "main" {
  communication_service_id = azurerm_communication_service.main.id
  email_service_domain_id  = azurerm_email_communication_service_domain.azure.id
}

resource "azurerm_key_vault_secret" "acs_connection_string" {
  name         = "acs-connection-string"
  key_vault_id = azurerm_key_vault.main.id
  value        = azurerm_communication_service.main.primary_connection_string
  depends_on   = [azurerm_role_assignment.me_kv_secrets_officer]
}