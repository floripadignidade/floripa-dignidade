/**
 * @file tests/src/lib/modules/messaging-engine/MessagingEngineModule.spec.ts
 * @section Quality Assurance - Messaging Engine Mirror Specification
 * @description Valida contratos Zod de mensajería, alertas, presencia, grupos y membresías,
 * mapeadores puros hacia PostgreSQL/Buzón Unificado, validación anti-SQLi/UUID en
 * `GetUnifiedCitizenInbox` y conteo `Content-Range` en `GetUnreadNotificationsCount`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  CommunicationGroupMembershipSchema,
  CommunicationGroupSchema,
  ConsolidateUnifiedInboxEvents,
  DirectMessageSchema,
  GetUnifiedCitizenInbox,
  GetUnreadNotificationsCount,
  type IUnifiedCommunicationEvent,
  MapDirectMessageToPersistence,
  MapMessageToUnifiedEvent,
  MapNotificationToUnifiedEvent,
  MODULE_MESSAGING_ENGINE_VERSION,
  PushPayloadSchema,
  SystemNotificationSchema,
  UserPresenceSchema,
} from '@floripa-dignidade/messaging-engine';

const mockValidateEnvironmentContractAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argsCollection),
}));

const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';
const SAMPLE_CITIZEN_UUID = '12345678-1234-4234-8234-123456789abc';

describe('@floripa-dignidade/messaging-engine', () => {
  const originalFetchReference = globalThis.fetch;

  beforeAll(() => {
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
      EMERGENCY_SECURITY_TOKEN: 'emergency-token-minimum-32-characters-ok',
      SOVEREIGN_EMERGENCY_TOKEN: 'emergency-token-minimum-32-characters-ok',
      WHATSAPP_VERIFY_TOKEN: 'verify-token-123456',
      WHATSAPP_APP_SECRET: 'whatsapp-app-secret-16',
      NEXT_PUBLIC_SITE_URL: 'https://floripa-dignidade.org',
      NODE_ENV: 'test',
      GOOGLE_GEMINI_API_KEY: 'AIzaSyFakeKeyValue1234567890abcd',
    });
  });

  afterEach(() => {
    mockValidateEnvironmentContractAction.mockReset();
    globalThis.fetch = originalFetchReference;
    jest.restoreAllMocks();
  });

  it('debe exponer la versión canónica 1.8.0 alineada con package.json', () => {
    expect(MODULE_MESSAGING_ENGINE_VERSION).toBe('1.8.0');
  });

  it('debe validar contratos estructurales de notificación, DM, presencia, push, grupo y membresía', () => {
    const validNotification = SystemNotificationSchema.parse({
      notificationIdentifier: '11111111-1111-4111-8111-111111111111',
      targetRecipientIdentifierLiteral: SAMPLE_CITIZEN_UUID,
      notificationPriorityLiteral: 'ROUTINE_INFO',
      notificationCategoryLiteral: 'SYSTEM_MAINTENANCE',
      headlineTitleLiteral: 'Alerta del Sistema',
      contentBodyLiteral: 'Cuerpo descriptivo de la notificación con más de cinco caracteres.',
      dispatchTimestampISO: '2026-11-30T12:00:00.000Z',
    });

    expect(validNotification.interactionStatusLiteral).toBe('DELIVERED_UNREAD');

    const validDirectMessage = DirectMessageSchema.parse({
      messageIdentifier: '33333333-3333-4333-8333-333333333333',
      conversationThreadIdentifier: '44444444-4444-4444-8444-444444444444',
      senderIdentityIdentifier: '55555555-5555-4555-8555-555555555555',
      recipientIdentityIdentifier: SAMPLE_CITIZEN_UUID,
      textContentBodyLiteral: 'Mensaje directo de auditoría ciudadana.',
      transmissionTimestampISO: '2026-11-30T12:00:00.000Z',
    });

    expect(validDirectMessage.containsSensitiveInformationBoolean).toBe(true);
    expect(validDirectMessage.currentMessageStatusLiteral).toBe('SENT_TO_SERVER');

    const persistenceRecord = MapDirectMessageToPersistence(
      validDirectMessage,
      SAMPLE_CORRELATION_UUID,
    );
    expect(Object.isFrozen(persistenceRecord)).toBe(true);
    expect(persistenceRecord.message_id).toBe(validDirectMessage.messageIdentifier);
    expect(persistenceRecord.correlation_id).toBe(SAMPLE_CORRELATION_UUID);

    const validPresence = UserPresenceSchema.parse({
      citizenIdentifier: '77777777-7777-4777-8777-777777777777',
      currentAvailabilityStatus: 'ONLINE',
      lastHeartbeatTimestampISO: '2026-11-30T12:00:00.000Z',
    });
    expect(validPresence.isPresencePubliclyVisibleBoolean).toBe(true);

    const validPush = PushPayloadSchema.parse({
      notificationHeadlineLiteral: 'Título Alerta Push',
      notificationBodyLiteral: 'Cuerpo breve para la pantalla bloqueada.',
      targetInteractionPathLiteral: '/transparencia',
      notificationTagIdentifier: 'ALERTA_TRANSPARENCIA',
    });
    expect(validPush.iconSourcePathLiteral).toBe('/brand/icon-192x192.png');

    const validGroup = CommunicationGroupSchema.parse({
      groupIdentifier: '88888888-8888-4888-8888-888888888888',
      officialDisplayNameLiteral: 'Círculo Centro Florianópolis',
      technicalSlugLiteral: 'circulo-centro-florianopolis',
      groupDescriptionLiteral: 'Espacio territorial de articulación ciudadana.',
      organizationalOwnerIdentifier: '99999999-9999-4999-8999-999999999999',
      occurrenceTimestampISO: '2026-11-30T12:00:00.000Z',
    });
    expect(validGroup.operationalStatusLiteral).toBe('ACTIVE');

    const validMembership = CommunicationGroupMembershipSchema.parse({
      membershipIdentifier: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      groupIdentifier: validGroup.groupIdentifier,
      citizenIdentifier: SAMPLE_CITIZEN_UUID,
      joinedAtTimestampISO: '2026-11-30T12:00:00.000Z',
      lastActivityTimestampISO: '2026-11-30T12:00:00.000Z',
    });
    expect(validMembership.currentStatusLiteral).toBe('ACTIVE');
  });

  it('debe mapear y consolidar eventos del buzón unificado en orden cronológico descendente', () => {
    const notification = SystemNotificationSchema.parse({
      notificationIdentifier: '11111111-1111-4111-8111-111111111111',
      targetRecipientIdentifierLiteral: SAMPLE_CITIZEN_UUID,
      notificationPriorityLiteral: 'CRITICAL_ALERT',
      notificationCategoryLiteral: 'TERRITORIAL_ALERT',
      headlineTitleLiteral: 'Alerta Crítica',
      contentBodyLiteral: 'Descripción detallada de la alerta territorial activa.',
      targetActionRouteLiteral: '/transparencia',
      dispatchTimestampISO: '2026-11-30T10:00:00.000Z',
    });

    const directMessage = DirectMessageSchema.parse({
      messageIdentifier: '33333333-3333-4333-8333-333333333333',
      conversationThreadIdentifier: '44444444-4444-4444-8444-444444444444',
      senderIdentityIdentifier: '55555555-5555-4555-8555-555555555555',
      recipientIdentityIdentifier: SAMPLE_CITIZEN_UUID,
      textContentBodyLiteral: 'Respuesta oficial sobre tu solicitud.',
      transmissionTimestampISO: '2026-11-30T11:30:00.000Z',
    });

    const mappedNotification: IUnifiedCommunicationEvent =
      MapNotificationToUnifiedEvent(notification);
    const mappedMessage: IUnifiedCommunicationEvent = MapMessageToUnifiedEvent(
      directMessage,
      'es-ES',
    );

    expect(mappedNotification.eventType).toBe('SYSTEM_NOTIFICATION');
    expect(mappedNotification.isCriticalBoolean).toBe(true);
    expect(mappedMessage.eventType).toBe('DIRECT_MESSAGE');
    expect(mappedMessage.headlineTitleLiteral).toBe('Mensaje Directo');

    const consolidatedCollection = ConsolidateUnifiedInboxEvents(
      [notification],
      [directMessage],
      'es-ES',
    );
    expect(consolidatedCollection).toHaveLength(2);
    expect(consolidatedCollection[0]?.eventIdentifier).toBe(directMessage.messageIdentifier);
    expect(consolidatedCollection[1]?.eventIdentifier).toBe(notification.notificationIdentifier);
  });

  it('debe rechazar identificadores ciudadanos inválidos o SQLi en GetUnifiedCitizenInbox y recuperar buzón válido', async () => {
    const fetchMockAction = jest.fn(async (requestUrlLiteral: string | URL | Request) => {
      const targetUrlLiteral = String(requestUrlLiteral);
      if (targetUrlLiteral.includes('system_notifications_ledger')) {
        return {
          ok: true,
          status: 200,
          json: async () => [],
        } as unknown as Response;
      }

      return {
        ok: true,
        status: 200,
        json: async () => [],
      } as unknown as Response;
    });
    globalThis.fetch = fetchMockAction as unknown as typeof fetch;

    await expect(
      GetUnifiedCitizenInbox('not-a-valid-uuid', 20, SAMPLE_CORRELATION_UUID),
    ).rejects.toThrow(ValidationException);
    await expect(
      GetUnifiedCitizenInbox("uuid' OR '1'='1", 20, SAMPLE_CORRELATION_UUID),
    ).rejects.toThrow(ValidationException);
    expect(fetchMockAction).not.toHaveBeenCalled();

    const inboxSnapshot = await GetUnifiedCitizenInbox(
      SAMPLE_CITIZEN_UUID,
      20,
      SAMPLE_CORRELATION_UUID,
    );

    expect(fetchMockAction).toHaveBeenCalledTimes(2);
    expect(String(fetchMockAction.mock.calls[0]?.[0])).toContain('order=dispatched_at.desc');
    expect(String(fetchMockAction.mock.calls[1]?.[0])).toContain('order=dispatched_at.desc');
    expect(inboxSnapshot.metadata.totalItemsQuantityNumeric).toBe(0);
    expect(Object.isFrozen(inboxSnapshot)).toBe(true);
  });

  it('debe consultar GetUnreadNotificationsCount parseando Content-Range con correlación distribuida', async () => {
    const fetchMockAction = jest.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          headers: new Headers({ 'Content-Range': '0-0/42' }),
        }) as unknown as Response,
    );
    globalThis.fetch = fetchMockAction as unknown as typeof fetch;

    const unreadCountNumeric = await GetUnreadNotificationsCount(
      SAMPLE_CITIZEN_UUID,
      SAMPLE_CORRELATION_UUID,
    );

    expect(unreadCountNumeric).toBe(42);
    expect(fetchMockAction).toHaveBeenCalledTimes(1);
    const [, requestInitSnapshot] = fetchMockAction.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect((requestInitSnapshot.headers as Record<string, string>)['Prefer']).toBe('count=exact');
    expect(
      (requestInitSnapshot.headers as Record<string, string>)['X-Floripa-Correlation-ID'],
    ).toBe(SAMPLE_CORRELATION_UUID);
  });
});
