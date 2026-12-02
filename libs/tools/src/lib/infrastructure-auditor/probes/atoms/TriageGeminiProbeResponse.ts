/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/TriageGeminiProbeResponse.ts
 * @section Infrastructure Auditor - Gemini Response Triage Engine (Atom)
 * @description Átomo encargado de evaluar la respuesta HTTP de Google Generative Language API,
 * extraer de forma acotada y segura el mensaje diagnóstico del servidor, clasificar códigos
 * RFC 9110 (`200 OK`, `400` solicitud/clave, `401/403` autenticación/permisos/facturación,
 * `404` modelo, `429` cuota, `5xx`), detectar degradación de latencia o falta de facturación,
 * certificar el snapshot contra `IndividualProviderAuditSnapshotSchema` y emitir telemetría SRE.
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
  type TProbeExecutionStatus,
} from '../../schemas/CloudInfrastructureAuditReport.schema';

const TRIAGE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'GEMINI_RESPONSE_TRIAGE_ATOM',
);
const PROBE_SUCCESSFUL_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('GEMINI_PROBE_SUCCESSFUL');
const AUTHENTICATION_REJECTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GEMINI_PROBE_AUTHENTICATION_REJECTED',
);
const HTTP_ERROR_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('GEMINI_PROBE_HTTP_ERROR');

const MAXIMUM_NOMINAL_LATENCY_IN_MILLISECONDS_QUANTITY = 1000;
const MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY = 280;
const AUTHENTICATION_HTTP_STATUS_CODES_SET = new Set<number>([401, 403]);
const GEMINI_API_KEY_REDACTION_PATTERN = /\b(?:AIza|AQ\.)[A-Za-z0-9_-]+/g;
const INVALID_KEY_BODY_PATTERN = /API_KEY_INVALID|API key not valid|API key expired/i;
const NO_BILLING_OR_CREDIT_PATTERN =
  /free tier is not available|set up billing|billing to upgrade|insufficient_quota|billing|credit|quota/i;

interface IGeminiProbeErrorDescriptor {
  readonly probeStatusLiteral: TProbeExecutionStatus;
  readonly statusDescriptionLiteral: string;
  readonly severityLevelLiteral: 'WARNING' | 'CRITICAL';
  readonly operationCodeLiteral: OperationCode;
}

const formatDetailSuffixAction = (responseSnippetLiteral: string): string =>
  responseSnippetLiteral.length > 0 ? ` (${responseSnippetLiteral})` : '';

const formatDiagnosticErrorLiteralAction = (incomingNetworkResponse: Response): string => {
  const trimmedStatusTextLiteral = incomingNetworkResponse.statusText.trim();
  return trimmedStatusTextLiteral.length > 0
    ? `HTTP_STATUS_${incomingNetworkResponse.status}_${trimmedStatusTextLiteral}`
    : `HTTP_STATUS_${incomingNetworkResponse.status}`;
};

const readGeminiErrorSnippetAction = async (incomingNetworkResponse: Response): Promise<string> => {
  try {
    const rawBodyTextLiteral = await incomingNetworkResponse.text();
    return rawBodyTextLiteral
      .replace(GEMINI_API_KEY_REDACTION_PATTERN, '[REDACTED_API_KEY]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY);
  } catch {
    return '';
  }
};

const resolveBadRequestDescriptorAction = (
  responseSnippetLiteral: string,
): IGeminiProbeErrorDescriptor => {
  const detailSuffixLiteral = formatDetailSuffixAction(responseSnippetLiteral);

  if (INVALID_KEY_BODY_PATTERN.test(responseSnippetLiteral)) {
    return {
      probeStatusLiteral: 'AUTHENTICATION_REJECTED',
      statusDescriptionLiteral: `Clave GOOGLE_GEMINI_API_KEY inválida o expirada en Google AI Studio (HTTP 400)${detailSuffixLiteral}.`,
      severityLevelLiteral: 'CRITICAL',
      operationCodeLiteral: AUTHENTICATION_REJECTED_OPERATION_CODE,
    };
  }

  return {
    probeStatusLiteral: 'UNREACHABLE_FAILURE',
    statusDescriptionLiteral: `Solicitud rechazada por Google Generative Language API (HTTP 400)${detailSuffixLiteral}.`,
    severityLevelLiteral: 'CRITICAL',
    operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
  };
};

const classifyGeminiErrorDescriptorAction = (
  httpStatusCodeNumeric: number,
  detailSuffixLiteral: string,
  responseSnippetLiteral: string,
): IGeminiProbeErrorDescriptor => {
  if (httpStatusCodeNumeric === 400) {
    return resolveBadRequestDescriptorAction(responseSnippetLiteral);
  }

  if (
    AUTHENTICATION_HTTP_STATUS_CODES_SET.has(httpStatusCodeNumeric) &&
    NO_BILLING_OR_CREDIT_PATTERN.test(responseSnippetLiteral)
  ) {
    return {
      probeStatusLiteral: 'DEGRADED_LATENCY',
      statusDescriptionLiteral: `Google AI Studio sin facturación o créditos activos (HTTP ${httpStatusCodeNumeric})${detailSuffixLiteral}.`,
      severityLevelLiteral: 'WARNING',
      operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
    };
  }

  if (AUTHENTICATION_HTTP_STATUS_CODES_SET.has(httpStatusCodeNumeric)) {
    return {
      probeStatusLiteral: 'AUTHENTICATION_REJECTED',
      statusDescriptionLiteral: `Autenticación o permisos rechazados por Google AI Studio (HTTP ${httpStatusCodeNumeric})${detailSuffixLiteral}.`,
      severityLevelLiteral: 'CRITICAL',
      operationCodeLiteral: AUTHENTICATION_REJECTED_OPERATION_CODE,
    };
  }

  if (httpStatusCodeNumeric === 404) {
    return {
      probeStatusLiteral: 'UNREACHABLE_FAILURE',
      statusDescriptionLiteral: `El modelo solicitado en Google AI Studio no existe o fue retirado (HTTP 404)${detailSuffixLiteral}.`,
      severityLevelLiteral: 'CRITICAL',
      operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
    };
  }

  if (httpStatusCodeNumeric === 429) {
    return {
      probeStatusLiteral: 'DEGRADED_LATENCY',
      statusDescriptionLiteral: `Límite de tasa excedido en Google AI Studio (HTTP 429)${detailSuffixLiteral}.`,
      severityLevelLiteral: 'WARNING',
      operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
    };
  }

  return {
    probeStatusLiteral: 'UNREACHABLE_FAILURE',
    statusDescriptionLiteral: `Google Gemini API respondió con error inesperado (HTTP ${httpStatusCodeNumeric})${detailSuffixLiteral}.`,
    severityLevelLiteral: 'CRITICAL',
    operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
  };
};

const emitAndBuildNominalGeminiSnapshotAction = (
  incomingNetworkResponse: Response,
  executionLatencyInMillisecondsQuantity: number,
  endpointTargetLiteral: string,
  correlationIdentifier: string,
): IIndividualProviderAuditSnapshot => {
  const isLatencyDegradedBoolean =
    executionLatencyInMillisecondsQuantity > MAXIMUM_NOMINAL_LATENCY_IN_MILLISECONDS_QUANTITY;
  const probeStatusLiteral: TProbeExecutionStatus = isLatencyDegradedBoolean
    ? 'DEGRADED_LATENCY'
    : 'NOMINAL_OPERATIONAL';
  const statusDescriptionLiteral = isLatencyDegradedBoolean
    ? `Google Gemini API operativa con latencia elevada (${executionLatencyInMillisecondsQuantity}ms).`
    : `Google Gemini API plenamente operativa y autenticada (${executionLatencyInMillisecondsQuantity}ms).`;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: isLatencyDegradedBoolean ? 'WARNING' : 'INFO',
    moduleIdentifierLiteral: TRIAGE_MODULE_IDENTIFIER,
    operationCodeLiteral: PROBE_SUCCESSFUL_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: statusDescriptionLiteral,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'INFRASTRUCTURE_PROBE_RESULT',
    contextMetadataSnapshot: Object.freeze({
      executionLatencyInMillisecondsQuantity,
      httpStatusCodeNumeric: incomingNetworkResponse.status,
    }),
  });

  return Object.freeze(
    IndividualProviderAuditSnapshotSchema.parse({
      providerIdentifier: 'GOOGLE_GEMINI_COGNITIVE_INFERENCE',
      probeStatusLiteral,
      executionLatencyInMillisecondsQuantity,
      statusDescriptionLiteral,
      endpointTargetLiteral,
      hasValidSecretFormatBoolean: true,
    }),
  );
};

/**
 * Procesa de forma segura la respuesta HTTP recibida de Google Gemini API y emite el diagnóstico.
 *
 * @param incomingNetworkResponse - Respuesta HTTP cruda devuelta por Google Generative Language API.
 * @param executionLatencyInMillisecondsQuantity - Latencia medida en milisegundos.
 * @param endpointTargetLiteral - URL consultada durante el sondeo.
 * @param correlationIdentifier - Identificador UUID v4 de correlación forense.
 * @returns {Promise<IIndividualProviderAuditSnapshot>} Snapshot inmutable y validado por Zod.
 */
export const TriageGeminiProbeResponse = async (
  incomingNetworkResponse: Response,
  executionLatencyInMillisecondsQuantity: number,
  endpointTargetLiteral: string,
  correlationIdentifier: string,
): Promise<IIndividualProviderAuditSnapshot> => {
  if (incomingNetworkResponse.ok) {
    return emitAndBuildNominalGeminiSnapshotAction(
      incomingNetworkResponse,
      executionLatencyInMillisecondsQuantity,
      endpointTargetLiteral,
      correlationIdentifier,
    );
  }

  const responseSnippetLiteral = await readGeminiErrorSnippetAction(incomingNetworkResponse);
  const detailSuffixLiteral = formatDetailSuffixAction(responseSnippetLiteral);
  const errorDescriptor = classifyGeminiErrorDescriptorAction(
    incomingNetworkResponse.status,
    detailSuffixLiteral,
    responseSnippetLiteral,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: errorDescriptor.severityLevelLiteral,
    moduleIdentifierLiteral: TRIAGE_MODULE_IDENTIFIER,
    operationCodeLiteral: errorDescriptor.operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral: errorDescriptor.statusDescriptionLiteral,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'INFRASTRUCTURE_PROBE_FAILURE',
    contextMetadataSnapshot: Object.freeze({
      httpStatusCodeNumeric: incomingNetworkResponse.status,
      endpointTargetLiteral,
      ...(responseSnippetLiteral.length > 0 && { responseSnippetLiteral }),
    }),
  });

  return Object.freeze(
    IndividualProviderAuditSnapshotSchema.parse({
      providerIdentifier: 'GOOGLE_GEMINI_COGNITIVE_INFERENCE',
      probeStatusLiteral: errorDescriptor.probeStatusLiteral,
      executionLatencyInMillisecondsQuantity,
      statusDescriptionLiteral: errorDescriptor.statusDescriptionLiteral,
      endpointTargetLiteral,
      hasValidSecretFormatBoolean: true,
      diagnosticErrorLiteral: formatDiagnosticErrorLiteralAction(incomingNetworkResponse),
    }),
  );
};
