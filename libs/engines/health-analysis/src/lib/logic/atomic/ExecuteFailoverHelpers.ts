/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/ExecuteFailoverHelpers.ts
 * @section Cognitive Logic - Failover Execution Helpers (Atom)
 * @description Átomos de soporte puro para evaluar respuestas degradadas, construir
 * opciones secundarias desacopladas de modelos primarios, enriquecer metadatos
 * inmutables y emitir telemetría de failover.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Tolerancia a Fallos).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
} from '@floripa-dignidade/telemetry';

import {
  type IInferenceResponse,
  InferenceResponseSchema,
  type TAIProvider,
} from '../../schemas/Inference.schema';
import {
  DetermineIntelligenceDriver,
  type IInferenceExecutionOptions,
} from '../IntelligenceProviderFactory';
import { ValidateCognitiveAdn } from './ValidateCognitiveAdn';

const FAILOVER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'COGNITIVE_FAILOVER_EXECUTOR',
);

export interface IProviderAttemptResult {
  readonly responseSnapshot?: IInferenceResponse;
  readonly caughtError?: unknown;
}

export const isDegradedInferenceResponseAction = (responseSnapshot: IInferenceResponse): boolean =>
  responseSnapshot.confidenceScore === 0 ||
  responseSnapshot.metadata['isFaultyBoolean'] === true ||
  responseSnapshot.metadata['statusLiteral'] === 'UNCONFIGURED_CREDENTIALS';

const buildSecondaryPromptOptionsAction = (
  optionsSnapshot: IInferenceExecutionOptions,
): Pick<
  IInferenceExecutionOptions,
  'localeIdentifier' | 'systemInstructionPromptLiteral' | 'responseMimeTypeLiteral'
> => ({
  ...(optionsSnapshot.localeIdentifier !== undefined && {
    localeIdentifier: optionsSnapshot.localeIdentifier,
  }),
  ...(optionsSnapshot.systemInstructionPromptLiteral !== undefined && {
    systemInstructionPromptLiteral: optionsSnapshot.systemInstructionPromptLiteral,
  }),
  ...(optionsSnapshot.responseMimeTypeLiteral !== undefined && {
    responseMimeTypeLiteral: optionsSnapshot.responseMimeTypeLiteral,
  }),
});

const buildSecondaryTuningOptionsAction = (
  optionsSnapshot: IInferenceExecutionOptions,
): Pick<
  IInferenceExecutionOptions,
  'timeoutInMillisecondsQuantity' | 'maxOutputTokensQuantity' | 'temperatureNumeric'
> => ({
  ...(optionsSnapshot.timeoutInMillisecondsQuantity !== undefined && {
    timeoutInMillisecondsQuantity: optionsSnapshot.timeoutInMillisecondsQuantity,
  }),
  ...(optionsSnapshot.maxOutputTokensQuantity !== undefined && {
    maxOutputTokensQuantity: optionsSnapshot.maxOutputTokensQuantity,
  }),
  ...(optionsSnapshot.temperatureNumeric !== undefined && {
    temperatureNumeric: optionsSnapshot.temperatureNumeric,
  }),
});

export const buildSecondaryOptionsAction = (
  optionsSnapshot: IInferenceExecutionOptions | undefined,
  correlationIdentifier: CorrelationIdentifier,
): IInferenceExecutionOptions => {
  if (!optionsSnapshot) {
    return { correlationIdentifier };
  }

  return {
    ...buildSecondaryPromptOptionsAction(optionsSnapshot),
    ...buildSecondaryTuningOptionsAction(optionsSnapshot),
    correlationIdentifier,
  };
};

export const enrichResponseMetadataAction = (
  responseSnapshot: IInferenceResponse,
  additionalMetadataSnapshot: Readonly<Record<string, unknown>>,
): IInferenceResponse =>
  Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: responseSnapshot.analysisId,
      confidenceScore: responseSnapshot.confidenceScore,
      observation: responseSnapshot.observation,
      suggestedAction: responseSnapshot.suggestedAction,
      detectedAnomalies: [...responseSnapshot.detectedAnomalies],
      metadata: Object.freeze({
        ...responseSnapshot.metadata,
        ...additionalMetadataSnapshot,
      }),
    }),
  );

export const emitFailoverSignalAction = (
  severityLevelLiteral: 'WARNING' | 'INFO' | 'ERROR',
  operationCodeLiteral: OperationCode,
  correlationIdentifier: CorrelationIdentifier,
  messageContentLiteral: string,
  semanticIntentTag: string,
  metadataSnapshot: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral,
    moduleIdentifierLiteral: FAILOVER_MODULE_IDENTIFIER,
    operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral,
    semanticIntentTag,
    contextMetadataSnapshot: Object.freeze(metadataSnapshot),
  });
};

export const attemptSingleProviderAction = async (
  payloadSnapshot: unknown,
  providerLiteral: TAIProvider,
  optionsSnapshot: IInferenceExecutionOptions,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IProviderAttemptResult> => {
  try {
    const executeDriverAction = DetermineIntelligenceDriver(providerLiteral, correlationIdentifier);
    const rawDriverResponse = await executeDriverAction(payloadSnapshot, optionsSnapshot);
    const validatedResponse = ValidateCognitiveAdn(rawDriverResponse, correlationIdentifier);
    return { responseSnapshot: validatedResponse };
  } catch (caughtExecutionError: unknown) {
    return { caughtError: caughtExecutionError };
  }
};
