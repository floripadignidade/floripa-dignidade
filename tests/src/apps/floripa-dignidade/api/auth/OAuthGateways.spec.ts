/**
 * @jest-environment node
 * @file tests/src/apps/floripa-dignidade/api/auth/OAuthGateways.spec.ts
 * @section Quality Assurance - OAuth/OIDC PKCE Gateways Mirror Specification
 * @description Valida inicio PKCE S256 (`GET /api/auth/oauth/[provider]/start`),
 * validación en tiempo constante de cookie `__Host-fd_oauth_state` y callback
 * federado `GET`/`POST` (`/api/auth/oauth/[provider]/callback`) incluyendo mapeo `gov.br`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001 y RFC 7636.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextRequest } from 'next/server';

import {
  OAUTH_STATE_HOST_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
} from '@floripa-dignidade/identity';

const mockValidateEnvironmentContractAction = jest.fn();
const mockGatherEnvironmentMetadataAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argumentsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argumentsCollection),
  GatherEnvironmentMetadata: (...argumentsCollection: unknown[]) =>
    mockGatherEnvironmentMetadataAction(...argumentsCollection),
}));

// eslint-disable-next-line @nx/enforce-module-boundaries
import {
  GET as callbackGetHandler,
  POST as callbackPostHandler,
} from '../../../../../../apps/floripa-dignidade/src/app/api/auth/oauth/[provider]/callback/route';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { GET as startGetHandler } from '../../../../../../apps/floripa-dignidade/src/app/api/auth/oauth/[provider]/start/route';

const createGovBrFetchMockAction = (onTrustScoreCaptured: (score: number) => void) =>
  jest.fn(async (inputUrl, initOptions) => {
    const targetUrlLiteral = String(inputUrl);
    const methodLiteral = (initOptions?.method ?? 'GET').toUpperCase();

    if (targetUrlLiteral.includes('/token')) {
      return new Response(
        JSON.stringify({ access_token: 'govbr-access-token', id_token: undefined }),
        { status: 200 },
      );
    }

    if (targetUrlLiteral.includes('/userinfo')) {
      return new Response(
        JSON.stringify({
          sub: 'govbr-subject-001',
          email: 'cidadao.ouro@gov.br',
          name: 'Carlos Oliveira',
          confiabilidade: 'Ouro',
        }),
        { status: 200 },
      );
    }

    if (targetUrlLiteral.includes('/citizen_identities_ledger') && methodLiteral === 'POST') {
      const bodyPayload = JSON.parse(String(initOptions?.body)) as { trust_weight_score: number };
      onTrustScoreCaptured(bodyPayload.trust_weight_score);
      return new Response(null, { status: 201 });
    }

    return new Response(JSON.stringify([]), { status: 200 });
  }) as typeof fetch;

describe('OAuth/OIDC PKCE Gateways (/api/auth/oauth/[provider]/{start,callback})', () => {
  const originalFetchAction = globalThis.fetch;

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    const environmentSnapshot = {
      RESEND_API_KEY: 're_test_key_1234567890',
      RESEND_FROM_EMAIL: 'noreply@floripa-dignidade.org',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 's'.repeat(60),
      DATABASE_URL: 'postgresql://user:pass@db.example.com:5432/postgres',
      S3_ENDPOINT: 'https://example.supabase.co/storage/v1/s3',
      S3_ACCESS_KEY_ID: 'access_key_123456',
      S3_SECRET_ACCESS_KEY: 'secret_key_123456',
      S3_REGION: 'sa-east-1',
      S3_BUCKET: 'media-vault',
      PAYLOAD_SECRET: 'portal-session-signing-secret-32-chars-ok',
      EMERGENCY_SECURITY_TOKEN: 'emergency-admin-challenge-secret-32-chars',
      SOVEREIGN_EMERGENCY_TOKEN: 'emergency-admin-challenge-secret-32-chars',
      WHATSAPP_VERIFY_TOKEN: 'verify-token-123456',
      WHATSAPP_APP_SECRET: 'whatsapp-app-secret-16',
      NEXT_PUBLIC_SITE_URL: 'https://floripa-dignidade.org',
      NODE_ENV: 'test',
      GOOGLE_GEMINI_API_KEY: 'AIzaSyFakeKeyValue1234567890abcd',
      GOOGLE_OAUTH_CLIENT_ID: 'google-client-id',
      GOOGLE_OAUTH_CLIENT_SECRET: 'google-client-secret',
      APPLE_OAUTH_CLIENT_ID: 'apple-client-id',
      APPLE_OAUTH_CLIENT_SECRET: 'apple-client-secret',
      GOV_BR_CLIENT_ID: 'govbr-client-id',
      GOV_BR_CLIENT_SECRET: 'govbr-client-secret',
      GOV_BR_OIDC_ISSUER_URL: 'https://sso.staging.acesso.gov.br',
    };
    mockValidateEnvironmentContractAction.mockResolvedValue(environmentSnapshot);
    mockGatherEnvironmentMetadataAction.mockReturnValue(environmentSnapshot);
  });

  afterEach(() => {
    globalThis.fetch = originalFetchAction;
    mockValidateEnvironmentContractAction.mockReset();
    mockGatherEnvironmentMetadataAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe generar desafío PKCE S256, emitir cookie __Host-fd_oauth_state y rechazar proveedor inválido', async () => {
    const startRequest = new NextRequest(
      'https://floripa-dignidade.org/api/auth/oauth/google/start?locale=pt-BR',
      {
        method: 'GET',
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-for': '192.0.2.1' },
      },
    );

    const startResponse = await startGetHandler(startRequest, {
      params: Promise.resolve({ provider: 'google' }),
    });

    expect(startResponse.status).toBe(302);
    const redirectTarget = new URL(startResponse.headers.get('location') ?? '');
    expect(redirectTarget.origin).toBe('https://accounts.google.com');
    expect(redirectTarget.searchParams.get('code_challenge_method')).toBe('S256');
    expect(redirectTarget.searchParams.get('code_challenge')).toBeTruthy();
    expect(redirectTarget.searchParams.get('state')).toBeTruthy();
    expect(startResponse.cookies.get(OAUTH_STATE_HOST_COOKIE_NAME_LITERAL)?.value).toBeDefined();

    const unsupportedRequest = new NextRequest(
      'https://floripa-dignidade.org/api/auth/oauth/unknown/start?locale=es-ES',
      {
        method: 'GET',
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-for': '192.0.2.2' },
      },
    );
    const unsupportedResponse = await startGetHandler(unsupportedRequest, {
      params: Promise.resolve({ provider: 'unknown' }),
    });
    expect(unsupportedResponse.status).toBe(302);
    expect(unsupportedResponse.headers.get('location')).toContain('/es-ES/error');
  });

  it('debe completar callback PKCE de gov.br (Ouro -> 1.0), vincular cuenta y emitir sesión', async () => {
    const startRequest = new NextRequest(
      'https://floripa-dignidade.org/api/auth/oauth/gov_br/start?locale=pt-BR',
      {
        method: 'GET',
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-for': '192.0.2.3' },
      },
    );
    const startResponse = await startGetHandler(startRequest, {
      params: Promise.resolve({ provider: 'gov_br' }),
    });
    const oauthStateCookieValue =
      startResponse.cookies.get(OAUTH_STATE_HOST_COOKIE_NAME_LITERAL)?.value ?? '';
    const authorizationUrl = new URL(startResponse.headers.get('location') ?? '');
    const stateLiteral = authorizationUrl.searchParams.get('state') ?? '';

    let insertedTrustWeightNumeric = 0;
    globalThis.fetch = createGovBrFetchMockAction((score) => {
      insertedTrustWeightNumeric = score;
    });

    const callbackRequest = new NextRequest(
      `https://floripa-dignidade.org/api/auth/oauth/gov_br/callback?code=auth-code-123&state=${encodeURIComponent(stateLiteral)}`,
      {
        method: 'GET',
        headers: {
          'x-forwarded-proto': 'https',
          'x-forwarded-for': '192.0.2.4',
          cookie: `${OAUTH_STATE_HOST_COOKIE_NAME_LITERAL}=${oauthStateCookieValue}`,
        },
      },
    );

    const callbackResponse = await callbackGetHandler(callbackRequest, {
      params: Promise.resolve({ provider: 'gov_br' }),
    });

    expect(callbackResponse.status).toBe(302);
    expect(insertedTrustWeightNumeric).toBe(1.0);
    expect(callbackResponse.headers.get('location')).toBe(
      'https://floripa-dignidade.org/pt-BR/perfil',
    );
    expect(
      callbackResponse.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value,
    ).toBeDefined();
    expect(callbackResponse.cookies.get(OAUTH_STATE_HOST_COOKIE_NAME_LITERAL)?.value).toBe('');
  });

  it('debe rechazar state manipulado en callback y procesar form_post de Apple ID', async () => {
    const tamperedCallbackRequest = new NextRequest(
      'https://floripa-dignidade.org/api/auth/oauth/apple/callback?code=123&state=bad',
      {
        method: 'GET',
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-for': '192.0.2.5' },
      },
    );
    const tamperedResponse = await callbackGetHandler(tamperedCallbackRequest, {
      params: Promise.resolve({ provider: 'apple' }),
    });
    expect(tamperedResponse.status).toBe(302);
    expect(tamperedResponse.headers.get('location')).toContain('/pt-BR/error');

    const appleForm = new FormData();
    appleForm.set('error', 'access_denied');
    const applePostRequest = new NextRequest(
      'https://floripa-dignidade.org/api/auth/oauth/apple/callback',
      {
        method: 'POST',
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-for': '192.0.2.6' },
        body: appleForm,
      },
    );
    const applePostResponse = await callbackPostHandler(applePostRequest, {
      params: Promise.resolve({ provider: 'apple' }),
    });
    expect(applePostResponse.status).toBe(302);
    expect(applePostResponse.headers.get('location')).toContain('/pt-BR/error');
  });
});
