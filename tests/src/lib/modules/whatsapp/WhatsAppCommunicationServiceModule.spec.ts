/**
 * @file tests/src/lib/modules/whatsapp/WhatsAppCommunicationServiceModule.spec.ts
 * @section Quality Assurance - WhatsApp Communication Service Mirror Specification
 * @description Valida versión, enmascaramiento LGPD telefónico E.164, firma HMAC-SHA256
 * isomórfica (`ValidateMetaSignature`), clasificación de mensajes, reporte de estados
 * inválidos en `ProcessWhatsAppChangeValue`, propagación de correlación en
 * `NormalizeWhatsAppDeliveryStatus` y diccionarios `ResolveWhatsAppDictionary`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  MaskSensitivePhoneIdentifier,
  MODULE_WHATSAPP_SERVICE_VERSION,
  NormalizeWhatsAppDeliveryStatus,
  ProcessIncomingWhatsAppEvent,
  ProcessWhatsAppChangeValue,
  ResolveWhatsAppDictionary,
  ValidateMetaSignature,
} from '@floripa-dignidade/whatsapp-communication-service';

const mockValidateEnvironmentContractAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argsCollection),
}));

const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';
const SAMPLE_APP_SECRET = 'whatsapp-app-secret-minimum-16';

const computeHexHmacSignatureAction = async (
  rawBodyLiteral: string,
  secretLiteral: string,
): Promise<string> => {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secretLiteral),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signatureBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(rawBodyLiteral),
  );
  const hexDigestLiteral = Array.from(new Uint8Array(signatureBuffer))
    .map((byteNumeric) => byteNumeric.toString(16).padStart(2, '0'))
    .join('');

  return `sha256=${hexDigestLiteral}`;
};

describe('@floripa-dignidade/whatsapp-communication-service', () => {
  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    mockValidateEnvironmentContractAction.mockResolvedValue({
      WHATSAPP_APP_SECRET: SAMPLE_APP_SECRET,
    });
  });

  afterEach(() => {
    mockValidateEnvironmentContractAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe exponer la versión 1.3.0, enmascarar teléfonos E.164 y resolver diccionarios', () => {
    expect(MODULE_WHATSAPP_SERVICE_VERSION).toBe('1.3.0');
    expect(MaskSensitivePhoneIdentifier('+5548999887766')).toBe('+554****66');
    expect(MaskSensitivePhoneIdentifier('123')).toBe('PROTECTED_IDENTITY');
    expect(MaskSensitivePhoneIdentifier('ANONYMOUS_RECIPIENT')).toBe('ANONYMOUS_RECIPIENT');

    expect(ResolveWhatsAppDictionary('es-ES').logs.TRIAGE_SEQUENCE_STARTED).toContain('Secuencia');
    expect(ResolveWhatsAppDictionary('en-US').logs.TRIAGE_SEQUENCE_STARTED).toContain('Triage');
    expect(ResolveWhatsAppDictionary('fr-FR').logs.TRIAGE_SEQUENCE_STARTED).toContain('Sequência');
  });

  it('debe autenticar firmas X-Hub-Signature-256 válidas y rechazar manipulación o cabecera inválida', async () => {
    const rawBodyLiteral = '{"object":"whatsapp_business_account","entry":[]}';
    const validHeaderLiteral = await computeHexHmacSignatureAction(
      rawBodyLiteral,
      SAMPLE_APP_SECRET,
    );

    const isVerifiedBoolean = await ValidateMetaSignature({
      rawRequestBodyLiteral: rawBodyLiteral,
      xHubSignatureHeaderLiteral: validHeaderLiteral,
      appSecretOverride: SAMPLE_APP_SECRET,
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });
    expect(isVerifiedBoolean).toBe(true);

    const isTamperedBoolean = await ValidateMetaSignature({
      rawRequestBodyLiteral: '{"tampered":true}',
      xHubSignatureHeaderLiteral: validHeaderLiteral,
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });
    expect(isTamperedBoolean).toBe(false);

    const isMalformedBoolean = await ValidateMetaSignature({
      rawRequestBodyLiteral: rawBodyLiteral,
      xHubSignatureHeaderLiteral: 'sha256=invalid-hex',
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });
    expect(isMalformedBoolean).toBe(false);

    await expect(
      ValidateMetaSignature({
        rawRequestBodyLiteral: '',
        xHubSignatureHeaderLiteral: validHeaderLiteral,
        correlationIdentifier: SAMPLE_CORRELATION_UUID,
      }),
    ).rejects.toThrow(ValidationException);
  });

  it('debe clasificar mensajes WABA, contar estados inválidos sin abortar el lote y propagar correlación', async () => {
    const metricsSnapshot = await ProcessWhatsAppChangeValue(
      {
        messages: [
          {
            from: '+5548999887766',
            id: 'wamid.text.1',
            timestamp: '1764518400',
            type: 'text',
            text: { body: 'Falta agua potable en el barrio Tapera.' },
          },
          {
            from: '+5548999887766',
            id: 'wamid.loc.2',
            timestamp: '1764518401',
            type: 'location',
            location: { latitude: -27.78, longitude: -48.55, name: 'Tapera' },
          },
        ],
        statuses: [
          {
            id: 'wamid.status.ok',
            status: 'delivered',
            timestamp: '1764518402',
            recipient_id: '+5548999887766',
          },
          {
            id: '',
            status: 'invalid_state',
          },
        ],
      },
      SAMPLE_CORRELATION_UUID as never,
      'es-ES',
    );

    expect(metricsSnapshot.processedMessagesQuantity).toBe(2);
    expect(metricsSnapshot.processedStatusesQuantity).toBe(2);
    expect(metricsSnapshot.failedItemsQuantity).toBe(1);

    let capturedStatusError: unknown;
    try {
      NormalizeWhatsAppDeliveryStatus({ status: 'bad' }, SAMPLE_CORRELATION_UUID);
    } catch (caughtError: unknown) {
      capturedStatusError = caughtError;
    }
    expect(capturedStatusError).toBeInstanceOf(ValidationException);
    expect(
      (capturedStatusError as ValidationException).runtimeContextSnapshot['correlationIdentifier'],
    ).toBe(SAMPLE_CORRELATION_UUID);
  });

  it('debe validar el sobre completo en ProcessIncomingWhatsAppEvent y rechazar payloads corruptos', async () => {
    await expect(
      ProcessIncomingWhatsAppEvent({ invalid: true }, SAMPLE_CORRELATION_UUID, 'es-ES'),
    ).rejects.toThrow(ValidationException);

    await expect(
      ProcessIncomingWhatsAppEvent(
        {
          object: 'whatsapp_business_account',
          entry: [
            {
              id: 'waba-1',
              changes: [
                {
                  field: 'messages',
                  value: {
                    messaging_product: 'whatsapp',
                    metadata: { display_phone_number: '554899999999', phone_number_id: '12345' },
                    messages: [
                      {
                        from: '+5548999887766',
                        id: 'wamid.contacts.1',
                        timestamp: '1764518400',
                        type: 'contacts',
                        contacts: [{ name: { formatted_name: 'Ana Silva' } }],
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
        SAMPLE_CORRELATION_UUID,
        'pt-BR',
      ),
    ).resolves.toBeUndefined();
  });
});
