module "authorizer" {
  source = "./authorizer"

  project               = local.project
  role_arn              = data.aws_ssm_parameter.lambda_role_arn.value
  stage                 = local.stage
  cognito_user_pool_id  = data.aws_ssm_parameter.cognito_user_pool_id.value
  cognito_app_client_id = data.aws_ssm_parameter.cognito_app_client_id.value
  cognito_web_client_id = data.aws_ssm_parameter.cognito_web_client_id.value
  tags                  = local.tags
}

# Las APIs que usan el authorizer (lambda-storage-v1, lambda-categories-v1, ...)
# leen este ARN de SSM, arman el authorizerUri y le dan permiso a su API
# Gateway para invocarlo (aws_lambda_permission en su propio Terraform).
resource "aws_ssm_parameter" "authorizer_arn" {
  name  = "/${local.stage}/${local.project}/lambda/authorizer-arn"
  type  = "String"
  value = module.authorizer.lambda_arn
  tags  = local.tags
}
