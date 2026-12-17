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
  clientId: requireEnv('COGNITO_CLIENT_ID'),
};
