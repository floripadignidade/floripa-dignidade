/**
 * @file apps/floripa-dignidade/src/app/api/analytics/events/logic/ExtractAnalyticsEventPayload.ts
 * @section Analytics Gateway Logic - Beacon Payload Extractor (Atom)
 * @description Átomo encargado de validar el payload analítico mediante `ReadBoundedJsonBody`
 * (escudo anti-DoS de 16 KiB) y certificar el contrato `AnalyticsEventIngestRequestSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ReadBoundedJsonBody } from '../../../_shared/ReadBoundedJsonBody';
import {
  AnalyticsEventIngestRequestSchema,
  type IAnalyticsEventIngestRequest,
  MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY,
} from '../schemas/AnalyticsEventIngestRequest.schema';

const EXTRACTOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'ANALYTICS_EVENT_PAYLOAD_EXTRACTOR',
);

const REJECTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ANALYTICS_INGEST_REQUEST_REJECTED',
);

/**
 * @interface IExtractedAnalyticsEventResult
 * @description Resultado sellado e inmutable con el evento validado y la correlación resuelta.
 */
export interface IExtractedAnalyticsEventResult {
  readonly validatedEventSnapshot: IAnalyticsEventIngestRequest;
  readonly resolvedCorrelationIdentifier: CorrelationIdentifier;
}

/**
 * Extrae, valida cuotas anti-DoS y certifica el evento analítico recibido en el Edge Gateway.
 *
 * @param incomingRequest - Solicitud HTTP POST entrante desde `sendBeacon` o `fetch`.
 * @param headerCorrelationIdentifier - Identificador UUID resuelto desde cabeceras HTTP.
 * @returns {Promise<IExtractedAnalyticsEventResult>} Evento validado e identificador unificado.
 */
export const ExtractAnalyticsEventPayload = async (
  incomingRequest: Request,
  headerCorrelationIdentifier: CorrelationIdentifier,
): Promise<IExtractedAnalyticsEventResult> => {
  const parsedJsonPayload = await ReadBoundedJsonBody({
    incomingRequest,
    maximumRawBodyBytesQuantity: MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY,
    errorCodePrefixLiteral: 'ANALYTICS_INGEST',
    moduleIdentifierLiteral: EXTRACTOR_MODULE_IDENTIFIER,
    rejectionOperationCode: REJECTION_OPERATION_CODE,
    semanticIntentTag: 'ANALYTICS_INGEST_VALIDATION_WARNING',
    correlationIdentifier: headerCorrelationIdentifier,
  });

  const contractValidationResult = AnalyticsEventIngestRequestSchema.safeParse(parsedJsonPayload);

  if (!contractValidationResult.success) {
    const validationIssuesCollection = contractValidationResult.error.flatten();

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: EXTRACTOR_MODULE_IDENTIFIER,
      operationCodeLiteral: REJECTION_OPERATION_CODE,
      correlationIdentifier: headerCorrelationIdentifier,
      messageContentLiteral:
        'Evento analítico rechazado en frontera: [ANALYTICS_INGEST_CONTRACT_VIOLATION].',
      semanticIntentTag: 'ANALYTICS_INGEST_VALIDATION_WARNING',
      contextMetadataSnapshot: Object.freeze({
        errorCodeLiteral: 'ANALYTICS_INGEST_CONTRACT_VIOLATION',
        httpStatusCodeNumeric: 400,
        validationIssuesCollection,
      }),
    });

    throw MapHttpErrorToException(400, 'ANALYTICS_INGEST_CONTRACT_VIOLATION', {
      validationIssuesCollection,
      correlationIdentifier: headerCorrelationIdentifier,
    });
  }

  const validatedEventSnapshot = contractValidationResult.data;
  const hasExplicitHeaderCorrelationBoolean =
    incomingRequest.headers.get('x-floripa-correlation-id') !== null;

  const resolvedCorrelationIdentifier = hasExplicitHeaderCorrelationBoolean
    ? headerCorrelationIdentifier
    : ResolveCorrelationIdentifier(
        validatedEventSnapshot.correlationIdentifier ?? headerCorrelationIdentifier,
      );

  return Object.freeze({
    validatedEventSnapshot,
    resolvedCorrelationIdentifier,
  });
};
