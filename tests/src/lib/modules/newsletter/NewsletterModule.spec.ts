/**
 * @file tests/src/lib/modules/newsletter/NewsletterModule.spec.ts
 * @section Quality Assurance - Newsletter Module Mirror Specification
 * @description Valida contratos LGPD de suscripción, generación HTML con enlace clicable
 * hacia `/api/newsletter/confirm` sin vocabulario legado, idempotencia ante `409 Conflict`
 * (`PENDING_VERIFICATION` vs `ACTIVE`), carga estática de diccionarios y transición de
 * activación `PENDING_VERIFICATION -> ACTIVE` en `ActivateCloudSubscription`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  ActivateCloudSubscription,
  LoadNewsletterLinguisticDictionary,
  MODULE_NEWSLETTER_VERSION,
  NewsletterSubscriptionRequestSchema,
  ProcessNewsletterSubscriptionRequest,
} from '@floripa-dignidade/newsletter';

const mockValidateEnvironmentContractAction = jest.fn();
const mockSendTransactionalEmailAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argsCollection),
}));

jest.mock('@floripa-dignidade/resend-provider', () => ({
  SendTransactionalEmail: (...argsCollection: unknown[]) =>
    mockSendTransactionalEmailAction(...argsCollection),
}));

const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';
const SAMPLE_VERIFICATION_UUID = '55555555-5555-4555-8555-555555555555';

describe('@floripa-dignidade/newsletter', () => {
  const originalFetchReference = globalThis.fetch;

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    mockValidateEnvironmentContractAction.mockResolvedValue({
      SUPABASE_URL: 'https://example.supabase.co/',
      SUPABASE_SERVICE_ROLE_KEY: 's'.repeat(60),
      RESEND_API_KEY: 're_test_key_1234567890',
      RESEND_FROM_EMAIL: 'Floripa Dignidade <noreply@floripa-dignidade.org>',
      NEXT_PUBLIC_SITE_URL: 'https://floripa-dignidade.org',
    });
    mockSendTransactionalEmailAction.mockResolvedValue('resend-message-123');
  });

  afterEach(() => {
    globalThis.fetch = originalFetchReference;
    mockValidateEnvironmentContractAction.mockReset();
    mockSendTransactionalEmailAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe exponer la versión 1.2.0, validar consentimiento LGPD y cargar diccionarios sin léxico legado', async () => {
    expect(MODULE_NEWSLETTER_VERSION).toBe('1.2.0');

    expect(
      NewsletterSubscriptionRequestSchema.safeParse({
        communicationIdentifierLiteral: 'ciudadana@example.org',
        verificationChannelPreference: 'ELECTRONIC_MAIL',
        preferredLinguisticLocaleIdentifier: 'es-ES',
        hasGivenPrivacyConsentBoolean: false,
      }).success,
    ).toBe(false);

    const spanishDictionary = await LoadNewsletterLinguisticDictionary(
      'es-ES',
      SAMPLE_CORRELATION_UUID,
    );
    expect(spanishDictionary.email.ctaButtonLiteral).toBe('Confirmar mi suscripción');
    expect(spanishDictionary.email.instructionLiteral.toLowerCase()).not.toContain('soberan');
  });

  it('debe insertar suscripción pendiente y enviar correo con enlace clicable hacia /api/newsletter/confirm', async () => {
    const fetchMockAction = jest.fn(async () => ({ ok: true, status: 201 }) as unknown as Response);
    globalThis.fetch = fetchMockAction as unknown as typeof fetch;

    const resultCorrelationId = await ProcessNewsletterSubscriptionRequest(
      {
        communicationIdentifierLiteral: 'Ciudadana@Example.org',
        verificationChannelPreference: 'ELECTRONIC_MAIL',
        preferredLinguisticLocaleIdentifier: 'es-ES',
        hasGivenPrivacyConsentBoolean: true,
      },
      SAMPLE_CORRELATION_UUID,
    );

    expect(resultCorrelationId).toBe(SAMPLE_CORRELATION_UUID);
    expect(fetchMockAction).toHaveBeenCalledTimes(1);
    expect(mockSendTransactionalEmailAction).toHaveBeenCalledTimes(1);

    const [, emailPayloadSnapshot, passedCorrelationId] = mockSendTransactionalEmailAction.mock
      .calls[0] as [
      Record<string, unknown>,
      { emailHtmlContentLiteral: string; targetRecipientAddressLiteral: string },
      string,
    ];

    expect(emailPayloadSnapshot.targetRecipientAddressLiteral).toBe('ciudadana@example.org');
    expect(emailPayloadSnapshot.emailHtmlContentLiteral).toContain(
      'https://floripa-dignidade.org/api/newsletter/confirm?token=',
    );
    expect(emailPayloadSnapshot.emailHtmlContentLiteral).toContain('&amp;locale=es-ES');
    expect(emailPayloadSnapshot.emailHtmlContentLiteral).toContain('Confirmar mi suscripción');
    expect(passedCorrelationId).toBe(SAMPLE_CORRELATION_UUID);
  });

  it('debe manejar 409 Conflict rotando token para PENDING_VERIFICATION y omitiendo reenvío si ya está ACTIVE', async () => {
    const pendingConflictFetchMock = jest.fn(async (requestUrlLiteral: string | URL | Request) => {
      const targetUrlLiteral = String(requestUrlLiteral);
      if (targetUrlLiteral.includes('select=status')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ status: 'PENDING_VERIFICATION' }],
        } as unknown as Response;
      }
      if (targetUrlLiteral.includes('status=eq.PENDING_VERIFICATION')) {
        return { ok: true, status: 204 } as unknown as Response;
      }
      return { ok: false, status: 409 } as unknown as Response;
    });
    globalThis.fetch = pendingConflictFetchMock as unknown as typeof fetch;

    await ProcessNewsletterSubscriptionRequest(
      {
        communicationIdentifierLiteral: 'pendiente@example.org',
        verificationChannelPreference: 'ELECTRONIC_MAIL',
        preferredLinguisticLocaleIdentifier: 'pt-BR',
        hasGivenPrivacyConsentBoolean: true,
      },
      SAMPLE_CORRELATION_UUID,
    );

    expect(pendingConflictFetchMock).toHaveBeenCalledTimes(3);
    expect(mockSendTransactionalEmailAction).toHaveBeenCalledTimes(1);

    mockSendTransactionalEmailAction.mockReset();

    const activeConflictFetchMock = jest.fn(async (requestUrlLiteral: string | URL | Request) => {
      const targetUrlLiteral = String(requestUrlLiteral);
      if (targetUrlLiteral.includes('select=status')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ status: 'ACTIVE' }],
        } as unknown as Response;
      }
      return { ok: false, status: 409 } as unknown as Response;
    });
    globalThis.fetch = activeConflictFetchMock as unknown as typeof fetch;

    await ProcessNewsletterSubscriptionRequest(
      {
        communicationIdentifierLiteral: 'activa@example.org',
        verificationChannelPreference: 'ELECTRONIC_MAIL',
        preferredLinguisticLocaleIdentifier: 'pt-BR',
        hasGivenPrivacyConsentBoolean: true,
      },
      SAMPLE_CORRELATION_UUID,
    );

    expect(activeConflictFetchMock).toHaveBeenCalledTimes(2);
    expect(mockSendTransactionalEmailAction).not.toHaveBeenCalled();
  });

  it('debe activar suscripción con ActivateCloudSubscription y rechazar tokens o canales inválidos', async () => {
    await expect(
      ProcessNewsletterSubscriptionRequest(
        {
          communicationIdentifierLiteral: '+5548999999999',
          verificationChannelPreference: 'WHATSAPP_MESSAGE',
          preferredLinguisticLocaleIdentifier: 'pt-BR',
          hasGivenPrivacyConsentBoolean: true,
        },
        SAMPLE_CORRELATION_UUID,
      ),
    ).rejects.toThrow(ValidationException);

    await expect(ActivateCloudSubscription('not-a-uuid', SAMPLE_CORRELATION_UUID)).rejects.toThrow(
      ValidationException,
    );

    const fetchMockAction = jest.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => [
            {
              id: '66666666-6666-4666-8666-666666666666',
              email_address: 'ciudadana@example.org',
              preferred_locale: 'es-ES',
              is_active_boolean: true,
            },
          ],
        }) as unknown as Response,
    );
    globalThis.fetch = fetchMockAction as unknown as typeof fetch;

    const activationResult = await ActivateCloudSubscription(
      SAMPLE_VERIFICATION_UUID,
      SAMPLE_CORRELATION_UUID,
    );

    expect(activationResult.isActivationSuccessfulBoolean).toBe(true);
    expect(activationResult.activatedCitizenEmailLiteral).toBe('ciudadana@example.org');
    const [requestUrlLiteral, requestInit] = fetchMockAction.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(requestUrlLiteral).toContain(`verification_token=eq.${SAMPLE_VERIFICATION_UUID}`);
    expect((requestInit.headers as Record<string, string>)['X-Floripa-Correlation-ID']).toBe(
      SAMPLE_CORRELATION_UUID,
    );
  });
});
