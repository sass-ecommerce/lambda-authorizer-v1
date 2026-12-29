import type { APIGatewayTokenAuthorizerEvent } from 'aws-lambda';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { authorizer } from '../../src/authorizer';
import { apiWildcardArn } from '../../src/authorizer/authorizer.policy';

const verify = jest.fn();

jest.mock('aws-jwt-verify', () => ({
  CognitoJwtVerifier: { create: jest.fn(() => ({ verify })) },
}));

const METHOD_ARN =
  'arn:aws:execute-api:us-east-1:123456789012:abc123/dev/POST/storage/presigned-upload';
const API_WILDCARD = 'arn:aws:execute-api:us-east-1:123456789012:abc123/dev/*';

const event = (authorizationToken: string): APIGatewayTokenAuthorizerEvent => ({
  type: 'TOKEN',
  authorizationToken,
  methodArn: METHOD_ARN,
});

beforeEach(() => {
  verify.mockReset();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => jest.restoreAllMocks());

describe('authorizer', () => {
  it('permite toda la API y entrega sub, userId y tenantId en el contexto', async () => {
    verify.mockResolvedValue({ sub: 'sub-1', id: 'user-1', tenantId: 'tenant-1' });

    const result = await authorizer(event('Bearer valid.jwt.token'));

    expect(verify).toHaveBeenCalledWith('valid.jwt.token');
    expect(result).toEqual({
      principalId: 'sub-1',
      policyDocument: {
        Version: '2012-10-17',
        Statement: [{ Action: 'execute-api:Invoke', Effect: 'Allow', Resource: API_WILDCARD }],
      },
      context: { sub: 'sub-1', userId: 'user-1', tenantId: 'tenant-1' },
    });
  });

  it('usuario sin tienda: tenantId y userId vacíos, nunca null', async () => {
    verify.mockResolvedValue({ sub: 'sub-2' });

    const result = await authorizer(event('Bearer valid.jwt.token'));

    expect(result.context).toEqual({ sub: 'sub-2', userId: '', tenantId: '' });
  });

  it('acepta "bearer" en minúsculas', async () => {
    verify.mockResolvedValue({ sub: 'sub-1', id: 'user-1', tenantId: 'tenant-1' });

    await expect(authorizer(event('bearer valid.jwt.token'))).resolves.toMatchObject({
      principalId: 'sub-1',
    });
  });

  it.each([
    ['vacío', ''],
    ['sin Bearer', 'valid.jwt.token'],
    ['otro esquema', 'Basic dXNlcjpwYXNz'],
    ['Bearer sin token', 'Bearer '],
  ])('rechaza con Unauthorized (401) un header %s', async (_case, header) => {
    await expect(authorizer(event(header))).rejects.toThrow(/^Unauthorized$/);
    expect(verify).not.toHaveBeenCalled();
  });

  it('rechaza con Unauthorized (401) un token inválido o vencido', async () => {
    verify.mockRejectedValue(new Error('Token expired'));

    await expect(authorizer(event('Bearer expired.jwt.token'))).rejects.toThrow(/^Unauthorized$/);
  });

  it('no registra el token en los logs', async () => {
    verify.mockRejectedValue(new Error('Invalid signature'));

    await expect(authorizer(event('Bearer secret.jwt.token'))).rejects.toThrow();

    const logged = (console.warn as jest.Mock).mock.calls.flat().join(' ');
    expect(logged).not.toContain('secret.jwt.token');
  });

  it('crea el verificador para access tokens de la app y del panel web', async () => {
    verify.mockResolvedValue({ sub: 'sub-1' });

    await authorizer(event('Bearer valid.jwt.token'));

    expect(CognitoJwtVerifier.create).toHaveBeenCalledWith({
      userPoolId: 'us-east-1_TestPool1',
      tokenUse: 'access',
      clientId: ['test-client-id', 'test-web-client-id'],
    });
  });

  it('sin COGNITO_WEB_CLIENT_ID acepta solo los tokens de la app', () => {
    const webClientId = process.env.COGNITO_WEB_CLIENT_ID;
    delete process.env.COGNITO_WEB_CLIENT_ID;
    try {
      jest.isolateModules(() => {
        const { authorizerConfig } = jest.requireActual<
          typeof import('../../src/authorizer/authorizer.config')
        >('../../src/authorizer/authorizer.config');
        expect(authorizerConfig.clientIds).toEqual(['test-client-id']);
      });
    } finally {
      process.env.COGNITO_WEB_CLIENT_ID = webClientId;
    }
  });
});

describe('apiWildcardArn', () => {
  it('reduce el methodArn a toda la API del stage', () => {
    expect(apiWildcardArn(METHOD_ARN)).toBe(API_WILDCARD);
  });

  it('falla con un methodArn inesperado', () => {
    expect(() => apiWildcardArn('arn:aws:execute-api:us-east-1:123:abc')).toThrow();
  });
});
