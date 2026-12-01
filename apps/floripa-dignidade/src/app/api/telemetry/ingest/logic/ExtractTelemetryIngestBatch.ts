/**
 * @file apps/floripa-dignidade/src/app/api/telemetry/ingest/logic/ExtractTelemetryIngestBatch.ts
 * @section Telemetry Gateway Logic - Client Ingest Batch Extractor (Atom)
 * @description Átomo encargado de validar la carga útil de `/api/telemetry/ingest` mediante
 * `ReadBoundedJsonBody` (escudo anti-DoS de 64 KiB) y normalizar el lote contra
 * `TelemetryIngestRequestSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ReadBoundedJsonBody } from '../../../_shared/ReadBoundedJsonBody';
import {
  type ITelemetryIngestBatch,
  MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY,
  TelemetryIngestRequestSchema,
} from '../schemas/TelemetryIngestRequest.schema';

const EXTRACTOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'TELEMETRY_INGEST_BATCH_EXTRACTOR',
);

const REJECTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'TELEMETRY_INGEST_REQUEST_REJECTED',
);

/**
 * Extrae, valida cuotas anti-DoS y normaliza un lote telemétrico entrante en Edge Runtime.
 *
 * @param incomingRequest - Solicitud HTTP POST entrante desde el cliente del ciudadano.
 * @param correlationIdentifierFallback - Identificador UUID v4 de trazabilidad distribuida.
 * @returns {Promise<ITelemetryIngestBatch>} Lote normalizado e inmutable con señales validadas.
 */
export const ExtractTelemetryIngestBatch = async (
  incomingRequest: Request,
  correlationIdentifierFallback?: string,
): Promise<ITelemetryIngestBatch> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  const parsedJsonPayload = await ReadBoundedJsonBody({
    incomingRequest,
    maximumRawBodyBytesQuantity: MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY,
    errorCodePrefixLiteral: 'TELEMETRY_INGEST',
    moduleIdentifierLiteral: EXTRACTOR_MODULE_IDENTIFIER,
    rejectionOperationCode: REJECTION_OPERATION_CODE,
    semanticIntentTag: 'TELEMETRY_INGEST_VALIDATION_WARNING',
    correlationIdentifier,
  });

  const contractValidationResult = TelemetryIngestRequestSchema.safeParse(parsedJsonPayload);

  if (!contractValidationResult.success) {
    const validationIssuesCollection = contractValidationResult.error.flatten();

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: EXTRACTOR_MODULE_IDENTIFIER,
      operationCodeLiteral: REJECTION_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Lote de telemetría rechazado en frontera: [TELEMETRY_INGEST_CONTRACT_VIOLATION].',
      semanticIntentTag: 'TELEMETRY_INGEST_VALIDATION_WARNING',
      contextMetadataSnapshot: Object.freeze({
        errorCodeLiteral: 'TELEMETRY_INGEST_CONTRACT_VIOLATION',
        httpStatusCodeNumeric: 400,
        validationIssuesCollection,
      }),
    });

    throw MapHttpErrorToException(400, 'TELEMETRY_INGEST_CONTRACT_VIOLATION', {
      validationIssuesCollection,
      correlationIdentifier,
    });
  }

  return contractValidationResult.data;
};
