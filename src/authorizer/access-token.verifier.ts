import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { authorizerConfig } from './authorizer.config';

/** Datos del usuario que el authorizer entrega a las Lambdas de negocio. */
export interface AuthenticatedUser {
  /** sub de Cognito. */
  sub: string;
  /** Id del usuario en la base de datos (claim `id` que agrega el trigger pre-token). */
  userId: string | null;
  /** Claim `tenantId` del trigger pre-token; null si el usuario aún no creó su tienda. */
  tenantId: string | null;
}

const createVerifier = () =>
  CognitoJwtVerifier.create({
    userPoolId: authorizerConfig.userPoolId,
    tokenUse: 'access',
    clientId: authorizerConfig.clientIds,
  });

// Se crea una vez por contenedor: el JWKS queda en caché entre invocaciones.
let verifier: ReturnType<typeof createVerifier> | undefined;

const optionalClaim = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : null;

/**
 * Valida firma, issuer, expiración, token_use=access y client_id: los mismos
 * chequeos que CognitoJwtStrategy en Nest. No exige ningún scope, así vale
 * igual para el login con email (SRP) y con Google (OAuth).
 * Lanza si el token no es válido.
 */
export const verifyAccessToken = async (token: string): Promise<AuthenticatedUser> => {
  verifier ??= createVerifier();
  const payload = await verifier.verify(token);
  return {
    sub: payload.sub,
    userId: optionalClaim(payload.id),
    tenantId: optionalClaim(payload.tenantId),
  };
};
