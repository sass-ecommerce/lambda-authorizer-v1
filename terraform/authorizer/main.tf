locals {
  function_name = "${var.project}-lambda-authorizer-${var.stage}-01"
}

module "lambda" {
  source = "sass-ecommerce/ctv-infraestructura-aws/modules/lambda"

  function_name      = local.function_name
  runtime            = "nodejs24.x"
  handler            = "index.authorizer"
  role_arn           = var.role_arn
  filename           = "${path.module}/../../authorizer.zip"
  source_code_hash   = filebase64sha256("${path.module}/../../authorizer.zip")
  memory_size        = 256
  timeout            = 5
  log_retention_days = 7

  # Solo valida el JWT: descarga el JWKS público de Cognito y no necesita
  # permisos adicionales en el rol compartido.
  environment_variables = {
    STAGE                 = var.stage
    COGNITO_USER_POOL_ID  = var.cognito_user_pool_id
    COGNITO_CLIENT_ID     = var.cognito_app_client_id
    COGNITO_WEB_CLIENT_ID = var.cognito_web_client_id
  }

  tags = var.tags
}
