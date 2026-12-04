/**
 * @jest-environment node
 * @file tests/src/apps/floripa-dignidade/api/auth/CredentialsGateways.spec.ts
 * @section Quality Assurance - Citizen Credentials Gateways Mirror Specification
 * @description Valida registro PBKDF2 (`POST /api/auth/register`), unicidad `409`,
 * login PBKDF2 en tiempo constante (`POST /api/auth/login`), bloqueo temporal `429`
 * tras 5 intentos fallidos y reinicio tras autenticación válida.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextRequest } from 'next/server';

import { PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL } from '@floripa-dignidade/identity';

const mockValidateEnvironmentContractAction = jest.fn();
const mockGatherEnvironmentMetadataAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argumentsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argumentsCollection),
  GatherEnvironmentMetadata: (...argumentsCollection: unknown[]) =>
    mockGatherEnvironmentMetadataAction(...argumentsCollection),
}));

// eslint-disable-next-line @nx/enforce-module-boundaries
import { POST as loginPostHandler } from '../../../../../../apps/floripa-dignidade/src/app/api/auth/login/route';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { POST as registerPostHandler } from '../../../../../../apps/floripa-dignidade/src/app/api/auth/register/route';

interface IInMemoryIdentityRow {
  citizen_id: string;
  assigned_authority_role: string;
  trust_weight_score: number;
  full_legal_name_literal: string | null;
  email_address_literal: string;
}

interface IInMemoryCredentialRow {
  citizen_id: string;
  password_hash_literal: string;
  password_salt_literal: string;
  hash_algorithm_literal: string;
  failed_login_attempts_count: number;
  locked_until_timestamp_iso: string | null;
}

interface IExtractedRequestMetadata {
  readonly methodLiteral: string;
  readonly rawBodyLiteral: string;
}

const STRONG_PASSWORD_LITERAL = 'FloripaDignidade#2026';

const extractRequestMetadataAction = (initOptions?: RequestInit): IExtractedRequestMetadata => {
  const rawMethodLiteral = initOptions?.method;
  const methodLiteral = rawMethodLiteral ? rawMethodLiteral.toUpperCase() : 'GET';
  const rawBodyValue = initOptions?.body;
  const rawBodyLiteral = rawBodyValue ? String(rawBodyValue) : '';
  return { methodLiteral, rawBodyLiteral };
};

const resolveIdentityGetResponseAction = (
  targetUrl: URL,
  identitiesStoreMap: Map<string, IInMemoryIdentityRow>,
): Response => {
  const rawEmailFilter = targetUrl.searchParams.get('email_address_literal');
  const emailFilterLiteral = rawEmailFilter ? rawEmailFilter.replace(/^eq\./, '') : '';
  const matchedRow = emailFilterLiteral ? identitiesStoreMap.get(emailFilterLiteral) : undefined;
  const rowsCollection = matchedRow ? [matchedRow] : [];
  return new Response(JSON.stringify(rowsCollection), { status: 200 });
};

const handleIdentitiesLedgerRequestAction = (
  methodLiteral: string,
  targetUrl: URL,
  rawBodyLiteral: string,
  identitiesStoreMap: Map<string, IInMemoryIdentityRow>,
): Response => {
  if (methodLiteral === 'GET') {
    return resolveIdentityGetResponseAction(targetUrl, identitiesStoreMap);
  }

  if (methodLiteral === 'POST') {
    const bodyPayload = JSON.parse(rawBodyLiteral) as IInMemoryIdentityRow;
    identitiesStoreMap.set(bodyPayload.email_address_literal, bodyPayload);
    return new Response(null, { status: 201 });
  }

  return new Response(JSON.stringify({}), { status: 404 });
};

const resolveCredentialGetResponseAction = (
  citizenFilterLiteral: string,
  credentialsStoreMap: Map<string, IInMemoryCredentialRow>,
): Response => {
  const matchedCredential = citizenFilterLiteral
    ? credentialsStoreMap.get(citizenFilterLiteral)
    : undefined;
  const rowsCollection = matchedCredential ? [matchedCredential] : [];
  return new Response(JSON.stringify(rowsCollection), { status: 200 });
};

const applyCredentialPatchResponseAction = (
  citizenFilterLiteral: string,
  rawBodyLiteral: string,
  credentialsStoreMap: Map<string, IInMemoryCredentialRow>,
): Response => {
  const existingCredential = citizenFilterLiteral
    ? credentialsStoreMap.get(citizenFilterLiteral)
    : undefined;
  if (existingCredential) {
    const patchPayload = JSON.parse(rawBodyLiteral) as Partial<IInMemoryCredentialRow>;
    credentialsStoreMap.set(citizenFilterLiteral, {
      ...existingCredential,
      ...patchPayload,
    });
  }
  return new Response(null, { status: 204 });
};

const handleAuthCredentialsRequestAction = (
  methodLiteral: string,
  targetUrl: URL,
  rawBodyLiteral: string,
  credentialsStoreMap: Map<string, IInMemoryCredentialRow>,
): Response => {
  const rawCitizenFilter = targetUrl.searchParams.get('citizen_id');
  const citizenFilterLiteral = rawCitizenFilter ? rawCitizenFilter.replace(/^eq\./, '') : '';

  if (methodLiteral === 'GET') {
    return resolveCredentialGetResponseAction(citizenFilterLiteral, credentialsStoreMap);
  }

  if (methodLiteral === 'POST') {
    const bodyPayload = JSON.parse(rawBodyLiteral) as IInMemoryCredentialRow;
    credentialsStoreMap.set(bodyPayload.citizen_id, bodyPayload);
    return new Response(null, { status: 201 });
  }

  if (methodLiteral === 'PATCH') {
    return applyCredentialPatchResponseAction(
      citizenFilterLiteral,
      rawBodyLiteral,
      credentialsStoreMap,
    );
  }

  return new Response(JSON.stringify({}), { status: 404 });
};

const createInMemorySupabaseFetchMockAction = (
  identitiesStoreMap: Map<string, IInMemoryIdentityRow>,
  credentialsStoreMap: Map<string, IInMemoryCredentialRow>,
): typeof fetch =>
  jest.fn(async (inputUrl: RequestInfo | URL, initOptions?: RequestInit) => {
    const targetUrl = new URL(String(inputUrl));
    const { methodLiteral, rawBodyLiteral } = extractRequestMetadataAction(initOptions);

    if (targetUrl.pathname.endsWith('/citizen_identities_ledger')) {
      return handleIdentitiesLedgerRequestAction(
        methodLiteral,
        targetUrl,
        rawBodyLiteral,
        identitiesStoreMap,
      );
    }

    if (targetUrl.pathname.endsWith('/citizen_auth_credentials')) {
      return handleAuthCredentialsRequestAction(
        methodLiteral,
        targetUrl,
        rawBodyLiteral,
        credentialsStoreMap,
      );
    }

    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

const executeFailedLoginAttemptsSequenceAction = async (
  emailAddressLiteral: string,
  attemptsCountQuantity: number,
): Promise<number> => {
  let lastHttpStatusNumeric = 200;
  for (let attemptIndex = 1; attemptIndex <= attemptsCountQuantity; attemptIndex += 1) {
    const failedLoginRequest = new NextRequest('https://floripa-dignidade.org/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': `203.0.113.${10 + attemptIndex}`,
      },
      body: JSON.stringify({
        emailAddressLiteral,
        passwordLiteral: 'WrongPassword#2026',
      }),
    });
    const failedResponse = await loginPostHandler(failedLoginRequest);
    lastHttpStatusNumeric = failedResponse.status;
  }
  return lastHttpStatusNumeric;
};

describe('Citizen Credentials Gateways (/api/auth/register & /api/auth/login)', () => {
  const originalFetchAction = globalThis.fetch;
  let identitiesStoreMap = new Map<string, IInMemoryIdentityRow>();
  let credentialsStoreMap = new Map<string, IInMemoryCredentialRow>();

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    identitiesStoreMap = new Map();
    credentialsStoreMap = new Map();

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
    };
    mockValidateEnvironmentContractAction.mockResolvedValue(environmentSnapshot);
    mockGatherEnvironmentMetadataAction.mockReturnValue(environmentSnapshot);

    globalThis.fetch = createInMemorySupabaseFetchMockAction(
      identitiesStoreMap,
      credentialsStoreMap,
    );
  });

  afterEach(() => {
    globalThis.fetch = originalFetchAction;
    mockValidateEnvironmentContractAction.mockReset();
    mockGatherEnvironmentMetadataAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe registrar cuenta ciudadana PBKDF2, emitir cookie y rechazar duplicados o claves débiles', async () => {
    const weakPasswordRequest = new NextRequest('https://floripa-dignidade.org/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.1' },
      body: JSON.stringify({
        emailAddressLiteral: 'cidadao@floripa-dignidade.org',
        passwordLiteral: 'weakpass1234',
      }),
    });
    const weakResponse = await registerPostHandler(weakPasswordRequest);
    expect(weakResponse.status).toBe(400);

    const validRegisterRequest = new NextRequest(
      'https://floripa-dignidade.org/api/auth/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-proto': 'https',
          'x-forwarded-for': '203.0.113.2',
        },
        body: JSON.stringify({
          emailAddressLiteral: 'Cidadao@Floripa-Dignidade.org',
          passwordLiteral: STRONG_PASSWORD_LITERAL,
          fullLegalNameLiteral: 'Maria Silva',
          hasGivenPrivacyConsentBoolean: true,
        }),
      },
    );

    const registerResponse = await registerPostHandler(validRegisterRequest);
    expect(registerResponse.status).toBe(201);
    expect(
      registerResponse.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value,
    ).toBeDefined();

    const storedCredential = Array.from(credentialsStoreMap.values())[0];
    expect(storedCredential?.hash_algorithm_literal).toBe('PBKDF2_SHA256');
    expect(storedCredential?.password_hash_literal).not.toBe(STRONG_PASSWORD_LITERAL);

    const duplicateRequest = new NextRequest('https://floripa-dignidade.org/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.3' },
      body: JSON.stringify({
        emailAddressLiteral: 'cidadao@floripa-dignidade.org',
        passwordLiteral: STRONG_PASSWORD_LITERAL,
      }),
    });
    const duplicateResponse = await registerPostHandler(duplicateRequest);
    expect(duplicateResponse.status).toBe(409);
  });

  it('debe autenticar login PBKDF2 y bloquear tras 5 intentos fallidos consecutivos', async () => {
    const registerRequest = new NextRequest('https://floripa-dignidade.org/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '203.0.113.10',
      },
      body: JSON.stringify({
        emailAddressLiteral: 'usuario.teste@floripa-dignidade.org',
        passwordLiteral: STRONG_PASSWORD_LITERAL,
      }),
    });
    await registerPostHandler(registerRequest);

    const lastFailedStatusNumeric = await executeFailedLoginAttemptsSequenceAction(
      'usuario.teste@floripa-dignidade.org',
      4,
    );
    expect(lastFailedStatusNumeric).toBe(401);

    const fifthFailedRequest = new NextRequest('https://floripa-dignidade.org/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.20' },
      body: JSON.stringify({
        emailAddressLiteral: 'usuario.teste@floripa-dignidade.org',
        passwordLiteral: 'WrongPassword#2026',
      }),
    });
    const lockedResponse = await loginPostHandler(fifthFailedRequest);
    expect(lockedResponse.status).toBe(429);
  });

  it('debe permitir acceso y reiniciar contador de fallos tras desbloqueo o login válido', async () => {
    const registerRequest = new NextRequest('https://floripa-dignidade.org/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '203.0.113.30',
      },
      body: JSON.stringify({
        emailAddressLiteral: 'usuario.desbloqueio@floripa-dignidade.org',
        passwordLiteral: STRONG_PASSWORD_LITERAL,
      }),
    });
    await registerPostHandler(registerRequest);

    const storedIdentity = identitiesStoreMap.get('usuario.desbloqueio@floripa-dignidade.org');
    if (storedIdentity) {
      const existingCredential = credentialsStoreMap.get(storedIdentity.citizen_id);
      if (existingCredential) {
        credentialsStoreMap.set(storedIdentity.citizen_id, {
          ...existingCredential,
          failed_login_attempts_count: 5,
          locked_until_timestamp_iso: new Date(Date.now() - 5_000).toISOString(),
        });
      }
    }

    const validLoginRequest = new NextRequest('https://floripa-dignidade.org/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': '203.0.113.32',
      },
      body: JSON.stringify({
        emailAddressLiteral: 'usuario.desbloqueio@floripa-dignidade.org',
        passwordLiteral: STRONG_PASSWORD_LITERAL,
      }),
    });
    const successResponse = await loginPostHandler(validLoginRequest);
    expect(successResponse.status).toBe(200);
    expect(
      successResponse.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value,
    ).toBeDefined();

    const resetCredential = storedIdentity
      ? credentialsStoreMap.get(storedIdentity.citizen_id)
      : undefined;
    expect(resetCredential?.failed_login_attempts_count).toBe(0);
    expect(resetCredential?.locked_until_timestamp_iso).toBeNull();
  });
});
