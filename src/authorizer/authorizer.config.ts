const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

/** Se lee al cargar el módulo: si falta una variable, la Lambda falla en el cold start. */
export const authorizerConfig = {
  userPoolId: requireEnv('COGNITO_USER_POOL_ID'),
  /** App móvil y, si está configurado, panel web: mismo user pool, un app client cada uno. */
  clientIds: [requireEnv('COGNITO_CLIENT_ID'), process.env.COGNITO_WEB_CLIENT_ID].filter(
    (id): id is string => Boolean(id),
  ),
};
