/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/ExecuteInferenceWithFailover.ts
 * @section Cognitive Logic - Multi-Provider Failover Inference Executor (Atom)
 * @description Orquestador atómico puro encargado de ejecutar la inferencia sobre el
 * proveedor primario y conmutar automáticamente al proveedor secundario complementario
 * (`GOOGLE_GEMINI` <-> `HUGGING_FACE`) si la respuesta primaria resulta degradada
 * (`confidenceScore === 0`, `isFaultyBoolean: true`, `UNCONFIGURED_CREDENTIALS`) o lanza fallo.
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
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  type IInferenceResponse,
  InferenceResponseSchema,
  type TAIProvider,
} from '../../schemas/Inference.schema';
import {
  DetermineIntelligenceDriver,
  type IInferenceExecutionOptions,
  ResolveSecondaryFailoverProvider,
} from '../IntelligenceProviderFactory';
import { ValidateCognitiveAdn } from './ValidateCognitiveAdn';

const FAILOVER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'COGNITIVE_FAILOVER_EXECUTOR',
);
const FAILOVER_TRIGGERED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PROVIDER_FAILOVER_TRIGGERED',
);
const FAILOVER_RECOVERED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PROVIDER_FAILOVER_RECOVERED',
);
const FAILOVER_EXHAUSTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PROVIDER_FAILOVER_EXHAUSTED',
);

/**
 * Parámetros inmutables para ejecutar inferencia cognitiva con conmutación automática.
 */
export interface IExecuteInferenceWithFailoverParameters {
  readonly payloadSnapshot: unknown;
  readonly primaryProviderLiteral: TAIProvider;
  readonly optionsSnapshot?: IInferenceExecutionOptions;
  readonly isFailoverEnabledBoolean?: boolean;
}

const isDegradedInferenceResponseAction = (responseSnapshot: IInferenceResponse): boolean =>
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

const buildSecondaryOptionsAction = (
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

const enrichResponseMetadataAction = (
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

const invokeSingleProviderAction = async (
  payloadSnapshot: unknown,
  providerLiteral: TAIProvider,
  optionsSnapshot: IInferenceExecutionOptions,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IInferenceResponse> => {
  const executeDriverAction = DetermineIntelligenceDriver(providerLiteral, correlationIdentifier);
  const rawDriverResponse = await executeDriverAction(payloadSnapshot, optionsSnapshot);
  return ValidateCognitiveAdn(rawDriverResponse, correlationIdentifier);
};

const emitFailoverSignalAction = (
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

const attemptPrimaryProviderAction = async (
  payloadSnapshot: unknown,
  primaryProviderLiteral: TAIProvider,
  primaryOptionsSnapshot: IInferenceExecutionOptions,
  correlationIdentifier: CorrelationIdentifier,
): Promise<{
  readonly responseSnapshot?: IInferenceResponse;
  readonly caughtError?: unknown;
}> => {
  try {
    const responseSnapshot = await invokeSingleProviderAction(
      payloadSnapshot,
      primaryProviderLiteral,
      primaryOptionsSnapshot,
      correlationIdentifier,
    );
    return { responseSnapshot };
  } catch (caughtExecutionError: unknown) {
    return { caughtError: caughtExecutionError };
  }
};

const executeSecondaryFailoverAttemptAction = async (
  payloadSnapshot: unknown,
  primaryProviderLiteral: TAIProvider,
  secondaryProviderLiteral: TAIProvider,
  optionsSnapshot: IInferenceExecutionOptions | undefined,
  correlationIdentifier: CorrelationIdentifier,
  primaryResponseSnapshot: IInferenceResponse | undefined,
  primaryCaughtError: unknown,
): Promise<IInferenceResponse> => {
  const secondaryOptionsSnapshot = buildSecondaryOptionsAction(
    optionsSnapshot,
    correlationIdentifier,
  );

  try {
    const secondaryResponseSnapshot = await invokeSingleProviderAction(
      payloadSnapshot,
      secondaryProviderLiteral,
      secondaryOptionsSnapshot,
      correlationIdentifier,
    );

    if (!isDegradedInferenceResponseAction(secondaryResponseSnapshot)) {
      emitFailoverSignalAction(
        'INFO',
        FAILOVER_RECOVERED_OPERATION_CODE,
        correlationIdentifier,
        `Conmutación cognitiva exitosa de [${primaryProviderLiteral}] hacia [${secondaryProviderLiteral}].`,
        'AI_PROVIDER_FAILOVER_RECOVERED',
        { primaryProviderLiteral, secondaryProviderLiteral },
      );

      return enrichResponseMetadataAction(secondaryResponseSnapshot, {
        isFailoverUsedBoolean: true,
        failoverFromProviderLiteral: primaryProviderLiteral,
        failoverToProviderLiteral: secondaryProviderLiteral,
        ...(primaryResponseSnapshot !== undefined && {
          primaryAnomaliesCollection: primaryResponseSnapshot.detectedAnomalies,
        }),
      });
    }

    emitFailoverSignalAction(
      'ERROR',
      FAILOVER_EXHAUSTED_OPERATION_CODE,
      correlationIdentifier,
      `Ambos proveedores cognitivos [${primaryProviderLiteral}] y [${secondaryProviderLiteral}] devolvieron estado degradado.`,
      'AI_PROVIDER_FAILOVER_EXHAUSTED',
      {
        primaryProviderLiteral,
        secondaryProviderLiteral,
        secondaryAnomaliesCollection: secondaryResponseSnapshot.detectedAnomalies,
      },
    );

    return enrichResponseMetadataAction(secondaryResponseSnapshot, {
      isFailoverAttemptedBoolean: true,
      failoverFromProviderLiteral: primaryProviderLiteral,
      failoverToProviderLiteral: secondaryProviderLiteral,
      ...(primaryResponseSnapshot !== undefined && {
        primaryAnomaliesCollection: primaryResponseSnapshot.detectedAnomalies,
      }),
    });
  } catch (secondaryCaughtError: unknown) {
    if (primaryResponseSnapshot !== undefined) {
      emitFailoverSignalAction(
        'ERROR',
        FAILOVER_EXHAUSTED_OPERATION_CODE,
        correlationIdentifier,
        `Conmutación hacia [${secondaryProviderLiteral}] falló tras degradación de [${primaryProviderLiteral}].`,
        'AI_PROVIDER_FAILOVER_EXHAUSTED',
        { primaryProviderLiteral, secondaryProviderLiteral },
      );

      return enrichResponseMetadataAction(primaryResponseSnapshot, {
        isFailoverAttemptedBoolean: true,
        failoverFromProviderLiteral: primaryProviderLiteral,
        failoverToProviderLiteral: secondaryProviderLiteral,
      });
    }

    throw secondaryCaughtError ?? primaryCaughtError;
  }
};

/**
 * Ejecuta la inferencia cognitiva con conmutación automática ante degradación o fallo del primario.
 *
 * @param parametersSnapshot - Payload, proveedor primario, opciones y bandera de failover.
 * @returns {Promise<IInferenceResponse>} Respuesta validada e inmutable del primario o failover.
 */
export const ExecuteInferenceWithFailover = async (
  parametersSnapshot: IExecuteInferenceWithFailoverParameters,
): Promise<IInferenceResponse> => {
  const { payloadSnapshot, primaryProviderLiteral, optionsSnapshot } = parametersSnapshot;
  const correlationIdentifier = ResolveCorrelationIdentifier(
    optionsSnapshot?.correlationIdentifier,
  );
  const isFailoverActiveBoolean =
    parametersSnapshot.isFailoverEnabledBoolean ??
    optionsSnapshot?.isFailoverEnabledBoolean ??
    true;
  const primaryOptionsSnapshot: IInferenceExecutionOptions = {
    ...optionsSnapshot,
    correlationIdentifier,
  };

  const { responseSnapshot: primaryResponseSnapshot, caughtError: primaryCaughtError } =
    await attemptPrimaryProviderAction(
      payloadSnapshot,
      primaryProviderLiteral,
      primaryOptionsSnapshot,
      correlationIdentifier,
    );

  if (
    primaryResponseSnapshot !== undefined &&
    !isDegradedInferenceResponseAction(primaryResponseSnapshot)
  ) {
    return primaryResponseSnapshot;
  }

  if (!isFailoverActiveBoolean) {
    if (primaryResponseSnapshot !== undefined) {
      return primaryResponseSnapshot;
    }
    throw primaryCaughtError;
  }

  const secondaryProviderLiteral = ResolveSecondaryFailoverProvider(primaryProviderLiteral);
  emitFailoverSignalAction(
    'WARNING',
    FAILOVER_TRIGGERED_OPERATION_CODE,
    correlationIdentifier,
    `Proveedor [${primaryProviderLiteral}] degradado; activando failover hacia [${secondaryProviderLiteral}].`,
    'AI_PROVIDER_FAILOVER_TRIGGERED',
    {
      primaryProviderLiteral,
      secondaryProviderLiteral,
      ...(primaryResponseSnapshot !== undefined && {
        primaryAnomaliesCollection: primaryResponseSnapshot.detectedAnomalies,
      }),
    },
  );

  return await executeSecondaryFailoverAttemptAction(
    payloadSnapshot,
    primaryProviderLiteral,
    secondaryProviderLiteral,
    primaryOptionsSnapshot,
    correlationIdentifier,
    primaryResponseSnapshot,
    primaryCaughtError,
  );
};
