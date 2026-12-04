/**
 * @jest-environment node
 * @file tests/src/apps/floripa-dignidade/api/auth/SessionGateways.spec.ts
 * @section Quality Assurance - Portal Session & Logout Gateways Mirror Specification
 * @description Valida emisión (`POST /api/auth/session`), verificación y renovación
 * deslizante (`GET /api/auth/session`), expiración e invalidación (`POST /api/auth/logout`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextRequest } from 'next/server';

import { IDENTITY_ACCESS_ROLES_COLLECTION } from '@floripa-dignidade/contracts';
import {
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  SignPortalSessionToken,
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
import { POST as logoutPostHandler } from '../../../../../../apps/floripa-dignidade/src/app/api/auth/logout/route';
// eslint-disable-next-line @nx/enforce-module-boundaries
import {
  GET as sessionGetHandler,
  POST as sessionPostHandler,
} from '../../../../../../apps/floripa-dignidade/src/app/api/auth/session/route';

const MOCK_PAYLOAD_SECRET = 'portal-session-signing-secret-32-chars-ok';
const MOCK_EMERGENCY_TOKEN = 'emergency-admin-challenge-secret-32-chars';

const buildEnvironmentSnapshot = () => ({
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
  PAYLOAD_SECRET: MOCK_PAYLOAD_SECRET,
  EMERGENCY_SECURITY_TOKEN: MOCK_EMERGENCY_TOKEN,
  SOVEREIGN_EMERGENCY_TOKEN: MOCK_EMERGENCY_TOKEN,
  WHATSAPP_VERIFY_TOKEN: 'verify-token-123456',
  WHATSAPP_APP_SECRET: 'whatsapp-app-secret-16',
  NEXT_PUBLIC_SITE_URL: 'https://floripa-dignidade.org',
  NODE_ENV: 'test',
  GOOGLE_GEMINI_API_KEY: 'AIzaSyFakeKeyValue1234567890abcd',
});

describe('Portal Session & Logout Gateways (/api/auth/session & /api/auth/logout)', () => {
  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    const snapshot = buildEnvironmentSnapshot();
    mockValidateEnvironmentContractAction.mockResolvedValue(snapshot);
    mockGatherEnvironmentMetadataAction.mockReturnValue(snapshot);
  });

  afterEach(() => {
    mockValidateEnvironmentContractAction.mockReset();
    mockGatherEnvironmentMetadataAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe emitir sesión anónima y administrativa verificada y rechazar desafío incorrecto', async () => {
    const anonymousRequest = new NextRequest('https://floripa-dignidade.org/api/auth/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '198.51.100.1',
      },
      body: JSON.stringify({ sessionModeLiteral: 'ANONYMOUS_CITIZEN' }),
    });

    const anonymousResponse = await sessionPostHandler(anonymousRequest);
    const anonymousBody = (await anonymousResponse.json()) as {
      isAuthenticatedBoolean: boolean;
      assignedAuthorityRoleLiteral: string;
    };

    expect(anonymousResponse.status).toBe(201);
    expect(anonymousBody.isAuthenticatedBoolean).toBe(true);
    expect(anonymousBody.assignedAuthorityRoleLiteral).toBe(
      IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
    );
    expect(
      anonymousResponse.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value,
    ).toBeDefined();

    const adminRequest = new NextRequest('https://floripa-dignidade.org/api/auth/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '198.51.100.2',
      },
      body: JSON.stringify({
        sessionModeLiteral: 'ADMINISTRATIVE_CHALLENGE',
        administrativeSecurityTokenLiteral: MOCK_EMERGENCY_TOKEN,
      }),
    });

    const adminResponse = await sessionPostHandler(adminRequest);
    const adminBody = (await adminResponse.json()) as { assignedAuthorityRoleLiteral: string };
    expect(adminResponse.status).toBe(201);
    expect(adminBody.assignedAuthorityRoleLiteral).toBe(
      IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
    );

    const rejectedAdminRequest = new NextRequest('https://floripa-dignidade.org/api/auth/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '198.51.100.3',
      },
      body: JSON.stringify({
        sessionModeLiteral: 'ADMINISTRATIVE_CHALLENGE',
        administrativeSecurityTokenLiteral: 'invalid-emergency-challenge-token-32',
      }),
    });

    const rejectedResponse = await sessionPostHandler(rejectedAdminRequest);
    expect(rejectedResponse.status).toBe(401);
  });

  it('debe verificar cookie válida, depurar cookie inválida y renovar sesión persistente con < 50% TTL', async () => {
    const anonymousGetRequest = new NextRequest('https://floripa-dignidade.org/api/auth/session', {
      method: 'GET',
      headers: { 'x-forwarded-for': '198.51.100.4' },
    });
    const anonymousGetResponse = await sessionGetHandler(anonymousGetRequest);
    const anonymousPayload = (await anonymousGetResponse.json()) as {
      isAuthenticatedBoolean: boolean;
    };
    expect(anonymousGetResponse.status).toBe(200);
    expect(anonymousPayload.isAuthenticatedBoolean).toBe(false);

    const tamperedGetRequest = new NextRequest('https://floripa-dignidade.org/api/auth/session', {
      method: 'GET',
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '198.51.100.5',
        cookie: `${PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL}=fd1.invalid.tampered`,
      },
    });
    const tamperedResponse = await sessionGetHandler(tamperedGetRequest);
    expect(tamperedResponse.status).toBe(200);
    expect(tamperedResponse.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value).toBe('');

    const baseEpochMs = 1_700_000_000_000;
    const dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(baseEpochMs);

    try {
      const signedCitizenToken = await SignPortalSessionToken({
        identityIdentifier: '11111111-1111-4111-8111-111111111111',
        assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
        anonymizedPublicNameLiteral: 'CIDADÃO TESTE',
        trustWeightScoreNumeric: 0.7,
        isSecureHttpsProtocolBoolean: true,
        signingSecretOverride: MOCK_PAYLOAD_SECRET,
      });

      dateNowSpy.mockReturnValue(baseEpochMs + 20_000_000 * 1_000);
      const slidingRequest = new NextRequest('https://floripa-dignidade.org/api/auth/session', {
        method: 'GET',
        headers: {
          'x-forwarded-proto': 'https',
          'x-forwarded-for': '198.51.100.6',
          cookie: `${PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL}=${signedCitizenToken.signedTokenLiteral}`,
        },
      });
      const slidingResponse = await sessionGetHandler(slidingRequest);
      const renewedCookieValue = slidingResponse.cookies.get(
        PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
      )?.value;
      expect(slidingResponse.status).toBe(200);
      expect(renewedCookieValue).toBeDefined();
      expect(renewedCookieValue).not.toBe(signedCitizenToken.signedTokenLiteral);
    } finally {
      dateNowSpy.mockRestore();
    }
  });

  it('debe invalidar deterministamente la sesión en POST /api/auth/logout', async () => {
    const signedToken = await SignPortalSessionToken({
      identityIdentifier: '11111111-1111-4111-8111-111111111111',
      assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
      anonymizedPublicNameLiteral: 'CIDADÃO TESTE',
      isSecureHttpsProtocolBoolean: true,
      signingSecretOverride: MOCK_PAYLOAD_SECRET,
    });

    const logoutRequest = new NextRequest('https://floripa-dignidade.org/api/auth/logout', {
      method: 'POST',
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '198.51.100.7',
        cookie: `${PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL}=${signedToken.signedTokenLiteral}`,
      },
    });

    const logoutResponse = await logoutPostHandler(logoutRequest);
    const logoutBody = (await logoutResponse.json()) as {
      isSessionTerminatedBoolean: boolean;
      defaultFallbackRoleLiteral: string;
    };

    expect(logoutResponse.status).toBe(200);
    expect(logoutBody.isSessionTerminatedBoolean).toBe(true);
    expect(logoutBody.defaultFallbackRoleLiteral).toBe(
      IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
    );
    expect(logoutResponse.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value).toBe('');
  });
});
