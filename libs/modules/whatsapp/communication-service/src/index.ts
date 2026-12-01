/**
 * @file libs/modules/whatsapp/communication-service/src/index.ts
 * @section WhatsApp Service - Master Entry Point (Barrel)
 * @description Único punto de exportación nominal autorizado para el servicio de
 * integración con Meta WhatsApp Cloud API, verificación HMAC-SHA256 isomórfica y
 * triaje concurrente de mensajes y estados.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión técnica sincronizada con `package.json`. */
export const MODULE_WHATSAPP_SERVICE_VERSION = '1.3.0';

/**
 * @section 1. Contratos Estructurales Zod
 */
export {
  WhatsAppMessageSchema,
  WhatsAppMessageTypeSchema,
  WhatsAppWebhookPayloadSchema,
  type IWhatsAppMessage,
  type IWhatsAppWebhookPayload,
  type TWhatsAppMessageType,
} from './lib/schemas/WhatsAppWebhook.schema';

export {
  ValidateMetaSignatureBaseSchema,
  ValidateMetaSignatureSchema,
  type IValidatedMetaSignatureData,
  type IValidateMetaSignatureParameters,
} from './lib/logic/atomic/schemas/ValidateMetaSignature.schema';

export {
  WhatsAppMessageClassificationSchema,
  WhatsAppMessageTargetSubsystemSchema,
  type IWhatsAppMessageClassification,
  type TWhatsAppMessageTargetSubsystem,
} from './lib/logic/atomic/schemas/WhatsAppMessageClassification.schema';

export {
  MetaDeliveryStatusLiteralSchema,
  MetaStatusErrorSchema,
  WhatsAppStatusUpdateSchema,
  type IMetaStatusError,
  type IWhatsAppStatusUpdate,
  type TMetaDeliveryStatusLiteral,
} from './lib/logic/atomic/schemas/WhatsAppStatusUpdate.schema';

/**
 * @section 2. Contratos y Resolución Lingüística (i18n)
 */
export {
  WhatsAppCommunicationI18nSchema,
  type IWhatsAppCommunicationI18n,
} from './lib/i18n/WhatsAppCommunicationI18n.schema';
export { ResolveWhatsAppDictionary } from './lib/i18n/ResolveWhatsAppDictionary';

/**
 * @section 3. Seguridad Criptográfica, Privacidad y Orquestadores
 */
export { ValidateMetaSignature } from './lib/logic/atomic/ValidateMetaSignature';
export { MaskSensitivePhoneIdentifier } from './lib/logic/atomic/MaskSensitivePhoneIdentifier';
export { ClassifyWhatsAppMessagePayload } from './lib/logic/atomic/ClassifyWhatsAppMessagePayload';
export { HandleIndividualWhatsAppMessage } from './lib/logic/atomic/HandleIndividualWhatsAppMessage';
export {
  NormalizeWhatsAppDeliveryStatus,
  type INormalizedDeliveryStatusSnapshot,
} from './lib/logic/atomic/NormalizeWhatsAppDeliveryStatus';
export { UpdateMessageTraceStatus } from './lib/logic/atomic/UpdateMessageTraceStatus';
export { ProcessIncomingWhatsAppEvent } from './lib/logic/orchestrators/ProcessIncomingWhatsAppEvent';
export {
  ProcessWhatsAppChangeValue,
  type IChangeValueProcessingMetrics,
} from './lib/logic/orchestrators/ProcessWhatsAppChangeValue';
