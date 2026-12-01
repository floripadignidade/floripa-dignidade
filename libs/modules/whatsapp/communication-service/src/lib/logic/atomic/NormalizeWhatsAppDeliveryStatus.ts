/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/NormalizeWhatsAppDeliveryStatus.ts
 * @section WhatsApp Logic - Delivery Status Normalizer (Atom)
 * @description Átomo encargado de validar mediante Zod actualizaciones de entrega
 * (`statuses[]`) de Meta WhatsApp Cloud API, convertir timestamps Unix Epoch a ISO 8601,
 * propagar `correlationIdentifier` y mapear severidad SRE inmutablemente.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  type SeverityLevel,
} from '@floripa-dignidade/telemetry';

import {
  type IWhatsAppStatusUpdate,
  type TMetaDeliveryStatusLiteral,
  WhatsAppStatusUpdateSchema,
} from './schemas/WhatsAppStatusUpdate.schema';

const NORMALIZER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'WHATSAPP_STATUS_NORMALIZER_ATOM',
);
const STATUS_CONTRACT_VIOLATION_OPERATION_CODE = OperationCodeSchema.parse(
  'WHATSAPP_STATUS_CONTRACT_VIOLATION',
);

const DELIVERY_STATUS_TO_SEVERITY_MAPPING: Readonly<
  Record<TMetaDeliveryStatusLiteral, SeverityLevel>
> = Object.freeze({
  sent: 'INFO',
  delivered: 'INFO',
  read: 'INFO',
  deleted: 'WARNING',
  failed: 'ERROR',
});

/**
 * Snapshot inmutable y normalizado para consumo de telemetría y auditoría.
 */
export interface INormalizedDeliveryStatusSnapshot {
  readonly metaMessageIdentifier: string;
  readonly deliveryStatusLiteral: TMetaDeliveryStatusLiteral;
  readonly rawRecipientIdentifierLiteral: string;
  readonly occurrenceTimestampISO: string;
  readonly isDeliveryFailureBoolean: boolean;
  readonly errorCodeNumeric?: number;
  readonly errorDetailsLiteral?: string;
  readonly conversationCategoryLiteral?: string;
  readonly suggestedSeverityLevelLiteral: SeverityLevel;
}

const convertUnixTimestampToIso8601Literal = (rawUnixTimestampLiteral: string): string => {
  const parsedSecondsQuantity = Number.parseInt(rawUnixTimestampLiteral.trim(), 10);
  if (Number.isNaN(parsedSecondsQuantity) || parsedSecondsQuantity <= 0) {
    return new Date().toISOString();
  }

  return new Date(parsedSecondsQuantity * 1000).toISOString();
};

const extractOptionalMetadata = (validatedStatus: IWhatsAppStatusUpdate) => {
  const firstErrorSnapshot = validatedStatus.errors?.[0];
  const errorDetailsLiteral = firstErrorSnapshot?.error_data?.details;
  const conversationCategoryLiteral = validatedStatus.conversation?.category;

  return {
    ...(firstErrorSnapshot?.code !== undefined && {
      errorCodeNumeric: firstErrorSnapshot.code,
    }),
    ...(errorDetailsLiteral !== undefined && { errorDetailsLiteral }),
    ...(conversationCategoryLiteral !== undefined && { conversationCategoryLiteral }),
  };
};

/**
 * Normaliza, valida perimetralmente y sella una actualización de estado de entrega de WhatsApp.
 *
 * @param rawStatusCandidate - Objeto crudo del estado recibido desde el webhook de Meta.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {INormalizedDeliveryStatusSnapshot} Datos normalizados y congelados inmutablemente.
 */
export const NormalizeWhatsAppDeliveryStatus = (
  rawStatusCandidate: unknown,
  correlationIdentifierFallback?: string,
): INormalizedDeliveryStatusSnapshot => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const validationResult = WhatsAppStatusUpdateSchema.safeParse(rawStatusCandidate);

  if (!validationResult.success) {
    const validationIssuesCollection = validationResult.error.flatten();

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: NORMALIZER_MODULE_IDENTIFIER,
      operationCodeLiteral: STATUS_CONTRACT_VIOLATION_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Actualización de estado de Meta WhatsApp rechazada por violación de contrato.',
      semanticIntentTag: 'WHATSAPP_STATUS_VALIDATION_WARNING',
      contextMetadataSnapshot: Object.freeze({ validationIssuesCollection }),
    });

    const validationException = new ValidationException(
      'WHATSAPP_STATUS_UPDATE_CONTRACT_VIOLATION',
      { validationIssuesCollection, correlationIdentifier },
    );

    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  const validatedStatus = validationResult.data;

  return Object.freeze({
    metaMessageIdentifier: validatedStatus.id,
    deliveryStatusLiteral: validatedStatus.status,
    rawRecipientIdentifierLiteral:
      validatedStatus.recipient_id ?? validatedStatus.recipient_user_id ?? 'ANONYMOUS_RECIPIENT',
    occurrenceTimestampISO: convertUnixTimestampToIso8601Literal(validatedStatus.timestamp),
    isDeliveryFailureBoolean: validatedStatus.status === 'failed',
    suggestedSeverityLevelLiteral: DELIVERY_STATUS_TO_SEVERITY_MAPPING[validatedStatus.status],
    ...extractOptionalMetadata(validatedStatus),
  });
};
