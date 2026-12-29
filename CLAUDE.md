# CLAUDE.md

Guía para Claude Code (claude.ai/code) al trabajar en este repositorio.

## Qué es

Lambda authorizer (tipo TOKEN) compartido por las APIs REST de las Lambdas (`lambda-storage-v1`, `lambda-categories-v1`, ...). Reemplaza la validación del JWT que hacía cada Lambda (y `CognitoJwtStrategy` en Nest).

- Lee `Authorization: Bearer <accessToken>` y valida con `aws-jwt-verify`: firma, issuer, expiración, `token_use=access` y `client_id` (app móvil o panel web, un app client cada uno en el mismo user pool). **No exige scope**: el login con email (SRP) y con Google (OAuth) traen scopes distintos.
- Si es válido devuelve `Allow` sobre **toda la API del stage** (`<apiArn>/<stage>/*`) y el contexto `{ sub, userId, tenantId }`. Las Lambdas de negocio lo leen en `event.requestContext.authorizer`.
- Si no, lanza `Error('Unauthorized')`: API Gateway responde 401 (gateway response `UNAUTHORIZED`).

## Reglas

- **La política debe cubrir toda la API**, no solo `methodArn`: API Gateway guarda el resultado en caché por token y lo reutiliza en las demás rutas; una política de una sola ruta responde 403 en el resto.
- **Contexto solo con string/number/boolean**: API Gateway rechaza `null`, objetos y arrays. Los opcionales (`userId`, `tenantId`) van como `''`.
- El mensaje de error debe ser exactamente `Unauthorized` (cualquier otro produce 500).
- Solo autentica. Si una ruta exige tienda (`tenantId`), lo decide la Lambda de negocio.
- `userId` y `tenantId` salen de los claims `id` y `tenantId` que agrega el trigger pre-token (`lambda-cognito-triggers-v1`). Son confiables porque los app clients de Cognito no permiten que el usuario escriba `custom:id` ni `custom:tenantId` (`write_attributes` en `ctv-infraestructura-aws`).
- Nunca registrar el token.

## Comandos

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a `.build/authorizer/`) y `npm run package` (a `authorizer.zip`, que sube Terraform).

## Infraestructura

- `terraform/`: Lambda `ctv-lambda-authorizer-<env>-01` (módulo `ctv-infraestructura-aws/modules/lambda`) con el rol compartido. Lee de SSM el rol, el user pool y los dos app clients (app y web).
- Publica su ARN en SSM: `/<env>/ctv/lambda/authorizer-arn`.
- State: `ctv-terraform-state-<env>`, key `lambdas/authorizer/<env>/terraform.tfstate`. El workflow despliega `develop` → dev, `staging` → staging, `main` → prod.

## Cómo lo usa una API

En su `api-gateway.yaml`:

```yaml
components:
  securitySchemes:
    LambdaAuthorizer:
      type: apiKey
      name: Authorization
      in: header
      x-amazon-apigateway-authtype: custom
      x-amazon-apigateway-authorizer:
        type: token
        authorizerUri: "${authorizer_invoke_uri}"
        authorizerResultTtlInSeconds: 300

paths:
  /ruta/protegida:
    post:
      security:
        - LambdaAuthorizer: []
```

En su Terraform: leer `/<env>/ctv/lambda/authorizer-arn`, armar `authorizer_invoke_uri` (`arn:aws:apigateway:<region>:lambda:path/2015-03-31/functions/<arn>/invocations`) y dar permiso con `aws_lambda_permission` (`principal = "apigateway.amazonaws.com"`, `source_arn = "<execution_arn>/authorizers/*"`). Agregar las gateway responses `UNAUTHORIZED` (401) y `ACCESS_DENIED` (403) con la envoltura `{ code, message, errors }`.
