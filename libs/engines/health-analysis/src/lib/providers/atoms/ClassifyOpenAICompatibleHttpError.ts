/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ClassifyOpenAICompatibleHttpError.ts
 * @section AI Providers - OpenAI-Compatible HTTP Error Classifier (Atom)
 * @description Clasifica códigos HTTP no exitosos y cuerpos JSON malformados en
 * proveedores OpenAI Chat Completions (incluyendo `402` de créditos y `429` de cuotas),
 * emite reporte forense SRE y sella la respuesta degradada contra `InferenceResponseSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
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
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  type SeverityLevel,
} from '@floripa-dignidade/telemetry';

import { type IInferenceResponse, InferenceResponseSchema } from '../../schemas/Inference.schema';
import type {
  IOpenAICompatibleRateLimitSnapshot,
  TOpenAICompatibleProvider,
} from '../schemas/OpenAICompatibleInferenceDriver.schema';
import { OpenAICompatibleErrorBodySchema } from '../schemas/TriageOpenAICompatibleResponse.schema';

const HTTP_ERROR_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_HTTP_ERROR',
);
const MALFORMED_JSON_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_MALFORMED_JSON',
);
const MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY = 256;

export interface IClassifyOpenAICompatibleErrorParameters {
  readonly providerLiteral: TOpenAICompatibleProvider;
  readonly incomingNetworkResponse: Response;
  readonly executionLatencyInMillisecondsQuantity: number;
  readonly modelIdentifierLiteral: string;
  readonly targetEndpointUrlLiteral: string;
  readonly correlationIdentifier: CorrelationIdentifier;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly rateLimitSnapshot?: IOpenAICompatibleRateLimitSnapshot;
}

interface IHttpErrorRule {
  readonly severityLevelLiteral: SeverityLevel;
  readonly anomalySuffixLiteral: string;
  readonly suggestedActionLiteral: IInferenceResponse['suggestedAction'];
}

const HTTP_STATUS_RULES_MAPPING: Readonly<Record<number, IHttpErrorRule>> = Object.freeze({
  400: {
    severityLevelLiteral: 'CRITICAL',
    anomalySuffixLiteral: 'MODEL_OR_REQUEST_UNSUPPORTED',
    suggestedActionLiteral: 'CODE_REFACTOR_REQUIRED',
  },
  401: {
    severityLevelLiteral: 'CRITICAL',
    anomalySuffixLiteral: 'AUTHENTICATION_REJECTED',
    suggestedActionLiteral: 'RESTART_MODULE',
  },
  402: {
    severityLevelLiteral: 'WARNING',
    anomalySuffixLiteral: 'BILLING_OR_CREDITS_REQUIRED',
    suggestedActionLiteral: 'NONE',
  },
  403: {
    severityLevelLiteral: 'CRITICAL',
    anomalySuffixLiteral: 'AUTHENTICATION_REJECTED',
    suggestedActionLiteral: 'RESTART_MODULE',
  },
  404: {
    severityLevelLiteral: 'CRITICAL',
    anomalySuffixLiteral: 'MODEL_OR_REQUEST_UNSUPPORTED',
    suggestedActionLiteral: 'CODE_REFACTOR_REQUIRED',
  },
  422: {
    severityLevelLiteral: 'CRITICAL',
    anomalySuffixLiteral: 'MODEL_OR_REQUEST_UNSUPPORTED',
    suggestedActionLiteral: 'CODE_REFACTOR_REQUIRED',
  },
  429: {
    severityLevelLiteral: 'WARNING',
    anomalySuffixLiteral: 'RATE_LIMIT_EXCEEDED',
    suggestedActionLiteral: 'NONE',
  },
  503: {
    severityLevelLiteral: 'WARNING',
    anomalySuffixLiteral: 'SERVICE_UNAVAILABLE',
    suggestedActionLiteral: 'NONE',
  },
});

const extractErrorDiagnosticLiteral = async (
  incomingNetworkResponse: Response,
): Promise<string | undefined> => {
  const rawErrorTextLiteral = await incomingNetworkResponse
    .text()
    .then((textLiteral) => textLiteral.trim())
    .catch(() => '');

  if (rawErrorTextLiteral.length === 0) {
    return undefined;
  }

  try {
    const parsedJson: unknown = JSON.parse(rawErrorTextLiteral);
    const parsedErrorResult = OpenAICompatibleErrorBodySchema.safeParse(parsedJson);
    if (!parsedErrorResult.success) {
      return rawErrorTextLiteral.slice(0, MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY);
    }

    const rawErrorField = parsedErrorResult.data.error;
    const messageLiteral =
      typeof rawErrorField === 'string'
        ? rawErrorField
        : (rawErrorField?.message ?? parsedErrorResult.data.message);
    return (messageLiteral ?? rawErrorTextLiteral).slice(0, MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY);
  } catch {
    return rawErrorTextLiteral.slice(0, MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY);
  }
};

/**
 * Clasifica respuestas HTTP no exitosas de proveedores OpenAI-Compatible.
 */
export const ClassifyOpenAICompatibleHttpError = async (
  parametersSnapshot: IClassifyOpenAICompatibleErrorParameters,
): Promise<IInferenceResponse> => {
  const {
    providerLiteral,
    incomingNetworkResponse,
    executionLatencyInMillisecondsQuantity,
    modelIdentifierLiteral,
    targetEndpointUrlLiteral,
    correlationIdentifier,
    moduleIdentifierLiteral,
    rateLimitSnapshot,
  } = parametersSnapshot;

  const httpStatusCodeNumeric = incomingNetworkResponse.status;
  const diagnosticDetailLiteral = await extractErrorDiagnosticLiteral(incomingNetworkResponse);
  const errorRule = HTTP_STATUS_RULES_MAPPING[httpStatusCodeNumeric] ?? {
    severityLevelLiteral: 'CRITICAL',
    anomalySuffixLiteral: 'UNEXPECTED_HTTP_ERROR',
    suggestedActionLiteral: 'RESTART_MODULE',
  };
  const anomalyCodeLiteral = `${providerLiteral}_${errorRule.anomalySuffixLiteral}`;

  ReportForensicException(
    MapHttpErrorToException(httpStatusCodeNumeric, anomalyCodeLiteral, {
      providerIdentifierLiteral: providerLiteral,
      modelIdentifierLiteral,
      targetEndpointUrlLiteral,
      ...(diagnosticDetailLiteral !== undefined && { diagnosticDetailLiteral }),
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    }),
    correlationIdentifier,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: errorRule.severityLevelLiteral,
    moduleIdentifierLiteral,
    operationCodeLiteral: HTTP_ERROR_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Error HTTP ${httpStatusCodeNumeric} recibido desde [${providerLiteral}].`,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'AI_INFERENCE_FAILURE',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifierLiteral: providerLiteral,
      httpStatusCodeNumeric,
      modelIdentifierLiteral,
      ...(diagnosticDetailLiteral !== undefined && { diagnosticDetailLiteral }),
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    }),
  });

  return Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: correlationIdentifier,
      confidenceScore: 0,
      observation: diagnosticDetailLiteral
        ? `${anomalyCodeLiteral} (HTTP ${httpStatusCodeNumeric}): ${diagnosticDetailLiteral}`
        : `${anomalyCodeLiteral} (HTTP ${httpStatusCodeNumeric})`,
      suggestedAction: errorRule.suggestedActionLiteral,
      detectedAnomalies: [`HTTP_STATUS_${httpStatusCodeNumeric}`, anomalyCodeLiteral],
      metadata: Object.freeze({
        isFaultyBoolean: true,
        providerIdentifierLiteral: providerLiteral,
        modelIdentifierLiteral,
        httpStatusCodeNumeric,
        ...(diagnosticDetailLiteral !== undefined && { diagnosticDetailLiteral }),
        ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
      }),
    }),
  );
};

/**
 * Emite diagnóstico controlado cuando una respuesta HTTP 200 entrega JSON malformado.
 */
export const BuildMalformedOpenAICompatibleJsonResponse = (
  parametersSnapshot: Omit<IClassifyOpenAICompatibleErrorParameters, 'incomingNetworkResponse'>,
): IInferenceResponse => {
  const {
    providerLiteral,
    executionLatencyInMillisecondsQuantity,
    modelIdentifierLiteral,
    targetEndpointUrlLiteral,
    correlationIdentifier,
    moduleIdentifierLiteral,
    rateLimitSnapshot,
  } = parametersSnapshot;

  ReportForensicException(
    MapHttpErrorToException(502, `MALFORMED_${providerLiteral}_JSON_BODY`, {
      providerIdentifierLiteral: providerLiteral,
      modelIdentifierLiteral,
      targetEndpointUrlLiteral,
    }),
    correlationIdentifier,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral,
    operationCodeLiteral: MALFORMED_JSON_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Respuesta HTTP 200 de [${providerLiteral}] rechazada por JSON malformado.`,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'AI_INFERENCE_CONTRACT_WARNING',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifierLiteral: providerLiteral,
      modelIdentifierLiteral,
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    }),
  });

  return Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: correlationIdentifier,
      confidenceScore: 0,
      observation: `Respuesta JSON malformada recibida desde [${providerLiteral}].`,
      suggestedAction: 'RESTART_MODULE',
      detectedAnomalies: ['MALFORMED_OPENAI_COMPATIBLE_JSON_RESPONSE'],
      metadata: Object.freeze({
        isFaultyBoolean: true,
        providerIdentifierLiteral: providerLiteral,
        modelIdentifierLiteral,
        executionLatencyInMillisecondsQuantity,
        ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
      }),
    }),
  );
};
