output "resource_group_name" {
  value = azurerm_resource_group.main.name
}

output "acr_login_server" {
  value = azurerm_container_registry.main.login_server
}

output "container_app_environment_name" {
  value = azurerm_container_app_environment.main.name
}

output "app_url" {
  value = "https://${azurerm_container_app.web.ingress[0].fqdn}"
}

output "github_deploy_client_id" {
  value = azurerm_user_assigned_identity.github_deploy.client_id
}

output "azure_tenant_id" {
  value = data.azurerm_client_config.current.tenant_id
}

output "azure_subscription_id" {
  value = data.azurerm_client_config.current.subscription_id
}

output "alert_sender_address" {
  value = "DoNotReply@${azurerm_email_communication_service_domain.azure.mail_from_sender_domain}"
}

output "function_app_name" {
  value = azurerm_function_app_flex_consumption.alerts.name
}