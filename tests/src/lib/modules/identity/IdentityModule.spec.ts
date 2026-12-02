/**
 * @file tests/src/lib/modules/identity/IdentityModule.spec.ts
 * @section Quality Assurance - Identity Module Mirror Specification
 * @description Valida sesiones `fd1.*` (emisión, verificación Fail-Closed, expiración y TTL
 * restante), políticas de cookie RFC 6265bis, verificación administrativa isomórfica Web Crypto,
 * aislamiento multi-tenant RBAC, cálculo bayesiano `[0.1..1.0]` y anonimización nominal.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityIdentifierSchema,
  OrganizationIdentifierSchema,
} from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  AnonymizeIdentityName,
  CalculateIdentityAuthority,
  PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  ResolveProfileSessionPolicy,
  SignPortalSessionToken,
  ValidateAccessIntegrity,
  ValidateInfrastructureAdministrativeAuthority,
  VerifyPortalSessionToken,
} from '@floripa-dignidade/identity';

const mockValidateEnvironmentContractAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argsCollection),
}));

const SAMPLE_SIGNING_SECRET_LITERAL = 'test-portal-signing-secret-with-32-chars-min';
const SAMPLE_EMERGENCY_TOKEN_SECRET = 'emergency-token-minimum-32-characters-ok';
const SAMPLE_IDENTITY_IDENTIFIER = IdentityIdentifierSchema.parse(
  '11111111-1111-4111-8111-111111111111',
);
const SAMPLE_ORG_A_IDENTIFIER = OrganizationIdentifierSchema.parse(
  '22222222-2222-4222-8222-222222222222',
);
const SAMPLE_ORG_B_IDENTIFIER = OrganizationIdentifierSchema.parse(
  '33333333-3333-4333-8333-333333333333',
);
const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';

describe('@floripa-dignidade/identity', () => {
  beforeAll(() => {
    if (typeof globalThis.crypto?.subtle === 'undefined') {
      Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
    }
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    mockValidateEnvironmentContractAction.mockResolvedValue({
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
      PAYLOAD_SECRET: 'payload-secret-key-minimum-32-characters',
      EMERGENCY_SECURITY_TOKEN: SAMPLE_EMERGENCY_TOKEN_SECRET,
      SOVEREIGN_EMERGENCY_TOKEN: SAMPLE_EMERGENCY_TOKEN_SECRET,
      WHATSAPP_VERIFY_TOKEN: 'verify-token-123456',
      WHATSAPP_APP_SECRET: 'whatsapp-app-secret-16',
      NEXT_PUBLIC_SITE_URL: 'https://floripa-dignidade.org',
      NODE_ENV: 'test',
      GOOGLE_GEMINI_API_KEY: 'AIzaSyFakeKeyValue1234567890abcd',
    });
  });

  afterEach(() => {
    mockValidateEnvironmentContractAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe resolver políticas de TTL por perfil y rechazar roles inválidos', () => {
    const citizenPolicy = ResolveProfileSessionPolicy(
      IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
    );
    const adminPolicy = ResolveProfileSessionPolicy(
      IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
    );

    expect(citizenPolicy.maxAgeInSecondsQuantity).toBe(31_536_000);
    expect(citizenPolicy.isPersistentCookieBoolean).toBe(true);
    expect(adminPolicy.maxAgeInSecondsQuantity).toBe(7_200);
    expect(adminPolicy.isPersistentCookieBoolean).toBe(false);
    expect(() => ResolveProfileSessionPolicy('INVALID_ROLE' as never)).toThrow(ValidationException);
  });

  it('debe firmar y verificar tokens fd1.* en tiempo constante, rechazar manipulación y calcular TTL restante', async () => {
    const issuedAtMsNumeric = 1_700_000_000_000;
    const dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(issuedAtMsNumeric);

    try {
      const signedResult = await SignPortalSessionToken({
        identityIdentifier: SAMPLE_IDENTITY_IDENTIFIER,
        assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR,
        anonymizedPublicNameLiteral: 'MARIA S.',
        trustWeightScoreNumeric: 0.8,
        isSecureHttpsProtocolBoolean: true,
        signingSecretOverride: SAMPLE_SIGNING_SECRET_LITERAL,
        correlationIdentifier: SAMPLE_CORRELATION_UUID,
      });

      expect(signedResult.cookieNameLiteral).toBe(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL);
      expect(signedResult.signedTokenLiteral.startsWith('fd1.')).toBe(true);
      expect(signedResult.cookieMaxAgeInSecondsQuantity).toBe(604_800);

      dateNowSpy.mockReturnValue(issuedAtMsNumeric + 100_000);

      const verifiedSnapshot = await VerifyPortalSessionToken(signedResult.signedTokenLiteral, {
        signingSecretOverride: SAMPLE_SIGNING_SECRET_LITERAL,
        correlationIdentifier: SAMPLE_CORRELATION_UUID,
      });

      expect(verifiedSnapshot).not.toBeNull();
      expect(verifiedSnapshot?.sessionMaxAgeInSecondsQuantity).toBe(604_700);
      expect(verifiedSnapshot?.assignedAuthorityRoleLiteral).toBe(
        IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR,
      );

      const tamperedTokenLiteral = `${signedResult.signedTokenLiteral.slice(0, -4)}AAAA`;
      const tamperedResult = await VerifyPortalSessionToken(tamperedTokenLiteral, {
        signingSecretOverride: SAMPLE_SIGNING_SECRET_LITERAL,
      });
      expect(tamperedResult).toBeNull();

      dateNowSpy.mockReturnValue(issuedAtMsNumeric + 700_000_000);
      const expiredResult = await VerifyPortalSessionToken(signedResult.signedTokenLiteral, {
        signingSecretOverride: SAMPLE_SIGNING_SECRET_LITERAL,
      });
      expect(expiredResult).toBeNull();

      const localSigned = await SignPortalSessionToken({
        identityIdentifier: SAMPLE_IDENTITY_IDENTIFIER,
        assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
        anonymizedPublicNameLiteral: 'MARIA S.',
        isSecureHttpsProtocolBoolean: false,
        signingSecretOverride: SAMPLE_SIGNING_SECRET_LITERAL,
      });
      expect(localSigned.cookieNameLiteral).toBe(PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL);
    } finally {
      dateNowSpy.mockRestore();
    }
  });

  it('debe validar autoridad administrativa mediante Web Crypto en tiempo constante y EMERGENCY_SECURITY_TOKEN', async () => {
    const isGrantedBoolean = await ValidateInfrastructureAdministrativeAuthority({
      administrativeSecurityTokenLiteral: SAMPLE_EMERGENCY_TOKEN_SECRET,
    });
    const isRejectedBoolean = await ValidateInfrastructureAdministrativeAuthority({
      administrativeSecurityTokenLiteral: 'wrong-emergency-token-minimum-32-chars',
    });

    expect(isGrantedBoolean).toBe(true);
    expect(isRejectedBoolean).toBe(false);
    await expect(
      ValidateInfrastructureAdministrativeAuthority({
        administrativeSecurityTokenLiteral: 'short',
      }),
    ).rejects.toThrow(ValidationException);
  });

  it('debe hacer cumplir multi-tenancy, RBAC ordinal, cálculo bayesiano y anonimización LGPD', async () => {
    const validIdentity = {
      identityIdentifier: SAMPLE_IDENTITY_IDENTIFIER,
      organizationIdentifier: SAMPLE_ORG_A_IDENTIFIER,
      assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR,
      anonymizedPublicNameLiteral: 'ANA S.',
      identityTrustWeightScoreNumeric: 0.8,
      trustLevelLiteral: 'SILVER' as const,
      contactPointMetadata: {
        primaryEmailAddressLiteral: 'ana.silveira@floripa-dignidade.org',
        hasVerifiedEmailBoolean: true,
        hasGivenPrivacyConsentBoolean: true,
      },
      lastIdentityMutationTimestampISO: '2025-01-01T00:00:00.000Z',
      accountActivationTimestampISO: '2025-01-01T00:00:00.000Z',
    };

    const authorizedIdentity = await ValidateAccessIntegrity(validIdentity, {
      targetOrganizationIdentifier: SAMPLE_ORG_A_IDENTIFIER,
      requiredAccessRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR,
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });
    expect(authorizedIdentity.identityIdentifier).toBe(SAMPLE_IDENTITY_IDENTIFIER);

    await expect(
      ValidateAccessIntegrity(validIdentity, {
        targetOrganizationIdentifier: SAMPLE_ORG_B_IDENTIFIER,
        requiredAccessRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR,
        correlationIdentifier: SAMPLE_CORRELATION_UUID,
      }),
    ).rejects.toThrow(ValidationException);

    const authorityResult = await CalculateIdentityAuthority({
      identityIdentifier: SAMPLE_IDENTITY_IDENTIFIER,
      socialProviderIdentifier: 'GOOGLE_IDENTITY',
      isIdentityLegallyVerifiedBoolean: true,
      occurrenceTimestampISO: '2024-01-01T00:00:00.000Z',
    });
    expect(authorityResult.authorityCoefficientNumeric).toBe(1.0);

    const anonymizedLiteral = await AnonymizeIdentityName({
      fullLegalNameLiteral: 'Ana   Luiza Silveira',
      anonymousPlaceholderLiteral: 'CIDADÃO',
    });
    expect(anonymizedLiteral).toBe('ANA S.');
  });
});
