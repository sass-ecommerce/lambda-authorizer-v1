# lambda-authorizer-v1

Lambda authorizer (TOKEN) de API Gateway para las APIs de Chapa Tu Venta. Valida el access token de Cognito (`Authorization: Bearer <token>`) y entrega `{ sub, userId, tenantId }` a la Lambda de negocio en `event.requestContext.authorizer`.

## Desarrollo

```bash
npm install
npm run typecheck && npm run lint && npm test
npm run build && npm run package   # → authorizer.zip
```

## Despliegue

GitHub Actions + Terraform: `develop` → dev, `staging` → staging, `main` → prod. Secrets: `TF_MODULES_TOKEN`, `AWS_ROLE_ARN`, `AWS_ROLE_ARN_PROD`.

Recursos: Lambda `ctv-lambda-authorizer-<env>-01` y parámetro SSM `/<env>/ctv/lambda/authorizer-arn`.

Ver `CLAUDE.md` para el contrato y cómo conectarlo a una API.
