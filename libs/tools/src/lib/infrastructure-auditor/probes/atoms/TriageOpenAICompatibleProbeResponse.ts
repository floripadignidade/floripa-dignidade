/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/TriageOpenAICompatibleProbeResponse.ts
 * @section Infrastructure Auditor - OpenAI-Compatible Response Triage Engine (Atom)
 * @description Audita respuestas HTTP `ok` de Groq Cloud y OpenRouter capturando
 * cabeceras oficiales de límites de tasa (`x-ratelimit-*`, `retry-after`), delega
 * respuestas de error en `ClassifyOpenAICompatibleProbeError` y sella el snapshot.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import {
  type IIndividualProviderAuditSnapshot,
  IndividualProviderAuditSnapshotSchema,
  type TInfrastructureProviderIdentifier,
  type TProbeExecutionStatus,
} from '../../schemas/CloudInfrastructureAuditReport.schema';
import { ClassifyOpenAICompatibleProbeError } from './ClassifyOpenAICompatibleProbeError';

const TRIAGE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'OPENAI_COMPATIBLE_PROBE_TRIAGE_ATOM',
);
const PROBE_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_PROBE_SUCCESSFUL',
);
const MAXIMUM_NOMINAL_LATENCY_IN_MILLISECONDS_QUANTITY = 1_500;

const TRACKED_RATE_LIMIT_HEADERS = [
  'x-ratelimit-limit-requests',
  'x-ratelimit-remaining-requests',
  'x-ratelimit-limit-tokens',
  'x-ratelimit-remaining-tokens',
  'x-ratelimit-reset-requests',
  'x-ratelimit-reset-tokens',
  'retry-after',
] as const;

const readQuotaHeadersSnapshotAction = (
  headersCollection: Headers,
): Readonly<Record<string, string>> | undefined => {
  const extractedHeadersRecord: Record<string, string> = {};
  for (const headerKeyLiteral of TRACKED_RATE_LIMIT_HEADERS) {
    const headerValueLiteral = headersCollection.get(headerKeyLiteral)?.trim();
    if (headerValueLiteral) {
      extractedHeadersRecord[headerKeyLiteral] = headerValueLiteral;
    }
  }

  return Object.keys(extractedHeadersRecord).length > 0
    ? Object.freeze(extractedHeadersRecord)
    : undefined;
};

/**
 * Evalúa la respuesta HTTP de Groq Cloud u OpenRouter y emite el veredicto certificado.
 */
export const TriageOpenAICompatibleProbeResponse = async (
  incomingNetworkResponse: Response,
  executionLatencyInMillisecondsQuantity: number,
  providerIdentifier: TInfrastructureProviderIdentifier,
  displayNameLiteral: string,
  endpointTargetLiteral: string,
  modelIdentifierLiteral: string,
  correlationIdentifier: string,
): Promise<IIndividualProviderAuditSnapshot> => {
  const quotaHeadersSnapshot = readQuotaHeadersSnapshotAction(incomingNetworkResponse.headers);

  if (!incomingNetworkResponse.ok) {
    return await ClassifyOpenAICompatibleProbeError(
      incomingNetworkResponse,
      executionLatencyInMillisecondsQuantity,
      providerIdentifier,
      displayNameLiteral,
      endpointTargetLiteral,
      modelIdentifierLiteral,
      correlationIdentifier,
      TRIAGE_MODULE_IDENTIFIER,
      quotaHeadersSnapshot,
    );
  }

  await incomingNetworkResponse.text().catch(() => '');

  const isLatencyDegradedBoolean =
    executionLatencyInMillisecondsQuantity > MAXIMUM_NOMINAL_LATENCY_IN_MILLISECONDS_QUANTITY;
  const probeStatusLiteral: TProbeExecutionStatus = isLatencyDegradedBoolean
    ? 'DEGRADED_LATENCY'
    : 'NOMINAL_OPERATIONAL';

  const remainingTokensLiteral = quotaHeadersSnapshot?.['x-ratelimit-remaining-tokens'];
  const quotaSummaryLiteral = remainingTokensLiteral
    ? `, TPM restante: ${remainingTokensLiteral}`
    : '';
  const statusDescriptionLiteral = isLatencyDegradedBoolean
    ? `${displayNameLiteral} operativo (${modelIdentifierLiteral}) con latencia elevada (${executionLatencyInMillisecondsQuantity}ms${quotaSummaryLiteral}).`
    : `${displayNameLiteral} plenamente operativo (${modelIdentifierLiteral}, ${executionLatencyInMillisecondsQuantity}ms${quotaSummaryLiteral}).`;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: isLatencyDegradedBoolean ? 'WARNING' : 'INFO',
    moduleIdentifierLiteral: TRIAGE_MODULE_IDENTIFIER,
    operationCodeLiteral: PROBE_SUCCESS_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: statusDescriptionLiteral,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'INFRASTRUCTURE_PROBE_RESULT',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifier,
      httpStatusCodeNumeric: incomingNetworkResponse.status,
      modelIdentifierLiteral,
      endpointTargetLiteral,
      ...(quotaHeadersSnapshot !== undefined && { quotaHeadersSnapshot }),
    }),
  });

  return Object.freeze(
    IndividualProviderAuditSnapshotSchema.parse({
      providerIdentifier,
      probeStatusLiteral,
      executionLatencyInMillisecondsQuantity,
      statusDescriptionLiteral,
      endpointTargetLiteral,
      hasValidSecretFormatBoolean: true,
    }),
  );
};
