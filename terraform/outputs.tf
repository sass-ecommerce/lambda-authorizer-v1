output "authorizer_lambda_name" {
  description = "Nombre de la Lambda authorizer"
  value       = module.authorizer.lambda_name
}

output "authorizer_lambda_arn" {
  description = "ARN de la Lambda authorizer (también en SSM /<env>/ctv/lambda/authorizer-arn)"
  value       = module.authorizer.lambda_arn
}

output "authorizer_arn_ssm_parameter" {
  description = "Parámetro SSM con el ARN de la Lambda authorizer"
  value       = aws_ssm_parameter.authorizer_arn.name
}
