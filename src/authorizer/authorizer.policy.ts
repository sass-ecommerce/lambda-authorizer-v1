import type { APIGatewayAuthorizerResult } from 'aws-lambda';
import type { AuthenticatedUser } from './access-token.verifier';

/**
 * Contexto que reciben las Lambdas de negocio en event.requestContext.authorizer.
 * API Gateway solo admite valores string, number o boolean: los opcionales van
 * como cadena vacía en vez de null.
 */
export interface AuthorizerContext {
  sub: string;
  userId: string;
  tenantId: string;
  [key: string]: string;
}

/**
 * arn:aws:execute-api:<region>:<account>:<apiId>/<stage>/<METHOD>/<path>
 *   → arn:aws:execute-api:<region>:<account>:<apiId>/<stage>/*
 *
 * La política se guarda en caché por token y se reutiliza para cualquier ruta
 * de la API: si solo permitiera la ruta pedida, la caché respondería 403 en
 * las demás.
 */
export const apiWildcardArn = (methodArn: string): string => {
  const [apiArn, stage] = methodArn.split('/');
  if (!apiArn || !stage) {
    throw new Error(`Unexpected methodArn: ${methodArn}`);
  }
  return `${apiArn}/${stage}/*`;
};

export const allowPolicy = (
  user: AuthenticatedUser,
  methodArn: string,
): APIGatewayAuthorizerResult & { context: AuthorizerContext } => ({
  principalId: user.sub,
  policyDocument: {
    Version: '2012-10-17',
    Statement: [
      {
        Action: 'execute-api:Invoke',
        Effect: 'Allow',
        Resource: apiWildcardArn(methodArn),
      },
    ],
  },
  context: {
    sub: user.sub,
    userId: user.userId ?? '',
    tenantId: user.tenantId ?? '',
  },
});
