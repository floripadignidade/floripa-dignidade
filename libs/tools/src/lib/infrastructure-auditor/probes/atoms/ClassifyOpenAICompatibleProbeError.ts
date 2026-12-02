/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/ClassifyOpenAICompatibleProbeError.ts
 * @section Infrastructure Auditor - OpenAI-Compatible Error Classifier (Atom)
 * @description Clasifica códigos HTTP no exitosos (`401/402/403`, `429/503`, `400/404/5xx`),
 * emite telemetría SRE con cuotas HTTP oficiales y construye el snapshot inmutable de fallo.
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
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import {
  type IIndividualProviderAuditSnapshot,
  IndividualProviderAuditSnapshotSchema,
  type TInfrastructureProviderIdentifier,
  type TProbeExecutionStatus,
} from '../../schemas/CloudInfrastructureAuditReport.schema';

const AUTH_REJECTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_PROBE_AUTH_REJECTED',
);
const HTTP_ERROR_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_PROBE_HTTP_ERROR',
);
const MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY = 200;
const NO_CREDIT_PATTERN = /credit|quota|billing|payment|insufficient/i;

interface IProbeErrorDescriptor {
  readonly probeStatusLiteral: TProbeExecutionStatus;
  readonly statusDescriptionLiteral: string;
  readonly severityLevelLiteral: 'WARNING' | 'CRITICAL';
  readonly operationCodeLiteral: OperationCode;
}

const readBoundedErrorSnippetAction = async (
  incomingNetworkResponse: Response,
): Promise<string> => {
  try {
    const rawBodyTextLiteral = await incomingNetworkResponse.text();
    return rawBodyTextLiteral
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY);
  } catch {
    return '';
  }
};

const resolveErrorDescriptorAction = (
  httpStatusCodeNumeric: number,
  displayNameLiteral: string,
  modelIdentifierLiteral: string,
  responseSnippetLiteral: string,
): IProbeErrorDescriptor => {
  const detailSuffixLiteral = responseSnippetLiteral ? ` (${responseSnippetLiteral})` : '';

  if (httpStatusCodeNumeric === 402 || NO_CREDIT_PATTERN.test(responseSnippetLiteral)) {
    return {
      probeStatusLiteral: 'DEGRADED_LATENCY',
      statusDescriptionLiteral: `${displayNameLiteral} sin créditos o facturación activa (HTTP ${httpStatusCodeNumeric})${detailSuffixLiteral}.`,
      severityLevelLiteral: 'WARNING',
      operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
    };
  }

  if (httpStatusCodeNumeric === 401 || httpStatusCodeNumeric === 403) {
    return {
      probeStatusLiteral: 'AUTHENTICATION_REJECTED',
      statusDescriptionLiteral: `${displayNameLiteral} rechazó la autenticación (HTTP ${httpStatusCodeNumeric})${detailSuffixLiteral}.`,
      severityLevelLiteral: 'CRITICAL',
      operationCodeLiteral: AUTH_REJECTED_OPERATION_CODE,
    };
  }

  if (httpStatusCodeNumeric === 429 || httpStatusCodeNumeric === 503) {
    return {
      probeStatusLiteral: 'DEGRADED_LATENCY',
      statusDescriptionLiteral: `${displayNameLiteral} operativo con límite temporal o carga (HTTP ${httpStatusCodeNumeric})${detailSuffixLiteral}.`,
      severityLevelLiteral: 'WARNING',
      operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
    };
  }

  return {
    probeStatusLiteral: 'UNREACHABLE_FAILURE',
    statusDescriptionLiteral: `${displayNameLiteral} respondió error HTTP ${httpStatusCodeNumeric} para [${modelIdentifierLiteral}]${detailSuffixLiteral}.`,
    severityLevelLiteral: 'CRITICAL',
    operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
  };
};

/**
 * Clasifica respuestas HTTP no exitosas de Groq Cloud u OpenRouter.
 */
export const ClassifyOpenAICompatibleProbeError = async (
  incomingNetworkResponse: Response,
  executionLatencyInMillisecondsQuantity: number,
  providerIdentifier: TInfrastructureProviderIdentifier,
  displayNameLiteral: string,
  endpointTargetLiteral: string,
  modelIdentifierLiteral: string,
  correlationIdentifier: string,
  moduleIdentifierLiteral: ModuleIdentifier,
  quotaHeadersSnapshot: Readonly<Record<string, string>> | undefined,
): Promise<IIndividualProviderAuditSnapshot> => {
  const responseSnippetLiteral = await readBoundedErrorSnippetAction(incomingNetworkResponse);
  const errorDescriptor = resolveErrorDescriptorAction(
    incomingNetworkResponse.status,
    displayNameLiteral,
    modelIdentifierLiteral,
    responseSnippetLiteral,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: errorDescriptor.severityLevelLiteral,
    moduleIdentifierLiteral,
    operationCodeLiteral: errorDescriptor.operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral: errorDescriptor.statusDescriptionLiteral,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'INFRASTRUCTURE_PROBE_FAILURE',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifier,
      httpStatusCodeNumeric: incomingNetworkResponse.status,
      modelIdentifierLiteral,
      endpointTargetLiteral,
      ...(responseSnippetLiteral.length > 0 && { responseSnippetLiteral }),
      ...(quotaHeadersSnapshot !== undefined && { quotaHeadersSnapshot }),
    }),
  });

  return Object.freeze(
    IndividualProviderAuditSnapshotSchema.parse({
      providerIdentifier,
      probeStatusLiteral: errorDescriptor.probeStatusLiteral,
      executionLatencyInMillisecondsQuantity,
      statusDescriptionLiteral: errorDescriptor.statusDescriptionLiteral,
      endpointTargetLiteral,
      hasValidSecretFormatBoolean: true,
      diagnosticErrorLiteral: `HTTP_STATUS_${incomingNetworkResponse.status}`,
    }),
  );
};
