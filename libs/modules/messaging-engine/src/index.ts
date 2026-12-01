/**
 * @file libs/modules/messaging-engine/src/index.ts
 * @section Messaging Engine - Master Package Entry Point (Barrel)
 * @description Punto único de exportación nominal para el módulo de mensajería,
 * alertas institucionales, notificaciones Web Push, presencia y gobernanza grupal.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Constante oficial de versión inmutable del módulo.
 */
export const MODULE_MESSAGING_ENGINE_VERSION = '1.8.0';

/**
 * @section 1. Contratos Estructurales Zod
 */
export {
  NotificationCategorySchema,
  NotificationIdentifierSchema,
  NotificationInteractionStatusSchema,
  NotificationPrioritySchema,
  SystemNotificationSchema,
  type INotificationInteractionStatus,
  type INotificationPriority,
  type ISystemNotification,
  type NotificationIdentifier,
} from './lib/schemas/SystemNotification.schema';

export {
  ConversationThreadIdentifierSchema,
  DirectMessageSchema,
  MessageContentTypeSchema,
  MessageIdentifierSchema,
  MessageStatusSchema,
  type ConversationThreadIdentifier,
  type IDirectMessage,
  type IMessageContentType,
  type IMessageStatus,
  type MessageIdentifier,
} from './lib/schemas/DirectMessage.schema';

export {
  CommunicationGroupSchema,
  GroupGovernanceModelSchema,
  GroupIdentifierSchema,
  GroupParticipationMetadataSchema,
  GroupVisibilityModeSchema,
  type ICommunicationGroup,
  type TGroupGovernanceModel,
  type TGroupIdentifier,
  type TGroupVisibilityMode,
} from './lib/schemas/CommunicationGroup.schema';

export {
  CommunicationGroupMembershipSchema,
  MembershipStatusSchema,
  ModerationRoleSchema,
  type ICommunicationGroupMembership,
  type TMembershipStatus,
} from './lib/schemas/CommunicationGroupMembership.schema';

export {
  AvailabilityStatusSchema,
  DevicePlatformSchema,
  UserPresenceSchema,
  type IUserPresence,
  type TAvailabilityStatus,
  type TDevicePlatform,
} from './lib/schemas/UserPresence.schema';

export { PushPayloadSchema, type IPushPayload } from './lib/schemas/PushPayload.schema';

/**
 * @section 2. Contratos Lingüísticos (i18n)
 */
export {
  MessagingEngineI18nSchema,
  type IMessagingEngineI18n,
} from './lib/i18n/MessagingEngineI18n.schema';

/**
 * @section 3. Despachadores y Transmisión
 */
export { DispatchPushNotification } from './lib/logic/dispatchers/DispatchPushNotification';
export { DispatchSystemNotification } from './lib/logic/dispatchers/DispatchSystemNotification';
export { PersistDirectMessageTransaction } from './lib/logic/dispatchers/PersistDirectMessageTransaction';
export { SendDirectMessage } from './lib/logic/dispatchers/SendDirectMessage';
export { TransmitPushSignal } from './lib/logic/dispatchers/TransmitPushSignal';

/**
 * @section 4. Mutadores y Gobernanza
 */
export { ArchiveMessageThread } from './lib/logic/mutators/ArchiveMessageThread';
export {
  ExecutePresenceSyncTransaction,
  type IPresenceSyncParameters,
} from './lib/logic/mutators/atomic/ExecutePresenceSyncTransaction';
export { CreateCommunicationGroup } from './lib/logic/mutators/CreateCommunicationGroup';
export { DelegateVotingAuthority } from './lib/logic/mutators/DelegateVotingAuthority';
export { ManageEnterpriseGroupMembership } from './lib/logic/mutators/ManageEnterpriseGroupMembership';
export { ManageGroupMembership } from './lib/logic/mutators/ManageGroupMembership';
export { MarkNotificationAsRead } from './lib/logic/mutators/MarkNotificationAsRead';
export { UpdateUserPresence } from './lib/logic/mutators/UpdateUserPresence';

/**
 * @section 5. Consultas y Descubrimiento
 */
export { FetchLedgerCount } from './lib/logic/queries/FetchLedgerCount';
export { FetchMessagingLedgerData } from './lib/logic/queries/FetchMessagingLedgerData';
export { FetchSingleLedgerRecord } from './lib/logic/queries/FetchSingleLedgerRecord';
export { GetCitizenPushToken } from './lib/logic/queries/GetCitizenPushToken';
export {
  GetUnifiedCitizenInbox,
  type IUnifiedInboxSnapshot,
} from './lib/logic/queries/GetUnifiedCitizenInbox';
export { GetUnreadNotificationsCount } from './lib/logic/queries/GetUnreadNotificationsCount';

/**
 * @section 6. Mapeadores de Datos
 */
export { ConsolidateUnifiedInboxEvents } from './lib/logic/mappers/ConsolidateUnifiedInboxEvents';
export { MapDirectMessageToPersistence } from './lib/logic/mappers/MapDirectMessageToPersistence';
export {
  MapMessageToUnifiedEvent,
  MapNotificationToUnifiedEvent,
  type IUnifiedCommunicationEvent,
} from './lib/logic/mappers/MapToUnifiedCommunicationEvent';

/**
 * @section 7. Sensores y Hooks React
 */
export { usePresenceTransmissionConnector } from './lib/logic/hooks/usePresenceTransmissionConnector';
