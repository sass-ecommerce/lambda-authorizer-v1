import type { APIGatewayAuthorizerResult, APIGatewayTokenAuthorizerEvent } from 'aws-lambda';
import { verifyAccessToken } from './access-token.verifier';
import { allowPolicy } from './authorizer.policy';

const BEARER = /^Bearer\s+(\S+)$/i;

/**
 * Este mensaje exacto hace que API Gateway responda 401 (gateway response
 * UNAUTHORIZED). Cualquier otro error se convierte en 500.
 */
const UNAUTHORIZED = 'Unauthorized';

/**
 * Authorizer de tipo TOKEN para las APIs REST de las Lambdas (storage,
 * categories, ...). Valida el access token de Cognito que llega en
 * `Authorization: Bearer <token>` y entrega sub, userId y tenantId en el
 * contexto. Solo autentica: cada Lambda decide si la ruta exige tenantId.
 */
export const authorizer = async (
  event: APIGatewayTokenAuthorizerEvent,
): Promise<APIGatewayAuthorizerResult> => {
  const token = BEARER.exec(event.authorizationToken ?? '')?.[1];
  if (!token) {
    console.warn('[authorizer] rejected: missing or malformed Bearer token');
    throw new Error(UNAUTHORIZED);
  }

  let user;
  try {
    user = await verifyAccessToken(token);
  } catch (error) {
    // Nunca se registra el token, solo el motivo.
    const reason = error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error';
    console.warn(`[authorizer] rejected: ${reason}`);
    throw new Error(UNAUTHORIZED);
  }

  return allowPolicy(user, event.methodArn);
};
