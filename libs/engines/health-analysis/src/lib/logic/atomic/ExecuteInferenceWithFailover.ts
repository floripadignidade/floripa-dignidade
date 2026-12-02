/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/ExecuteInferenceWithFailover.ts
 * @section Cognitive Logic - Elastic Multi-Provider Failover Executor (Atom)
 * @description Orquestador atómico encargado de ejecutar inferencia sobre el proveedor
 * primario y recorrer la cadena dinámica de proveedores configurados (`GROQ`, `OPENROUTER`,
 * `GOOGLE_GEMINI`, `HUGGING_FACE`) ante degradación o fallo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Tolerancia a Fallos).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import type { IInferenceResponse, TAIProvider } from '../../schemas/Inference.schema';
import {
  type IInferenceExecutionOptions,
  ResolveActiveCognitiveProvidersChain,
  type TPhysicalCognitiveProvider,
} from '../IntelligenceProviderFactory';
import {
  attemptSingleProviderAction,
  buildSecondaryOptionsAction,
  emitFailoverSignalAction,
  enrichResponseMetadataAction,
  type IProviderAttemptResult,
  isDegradedInferenceResponseAction,
} from './ExecuteFailoverHelpers';

const FAILOVER_TRIGGERED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PROVIDER_FAILOVER_TRIGGERED',
);
const FAILOVER_RECOVERED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PROVIDER_FAILOVER_RECOVERED',
);
const FAILOVER_EXHAUSTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PROVIDER_FAILOVER_EXHAUSTED',
);

export interface IExecuteInferenceWithFailoverParameters {
  readonly payloadSnapshot: unknown;
  readonly primaryProviderLiteral: TAIProvider;
  readonly optionsSnapshot?: IInferenceExecutionOptions;
  readonly isFailoverEnabledBoolean?: boolean;
}

const resolveFailoverEnabledBooleanAction = (
  parametersSnapshot: IExecuteInferenceWithFailoverParameters,
): boolean => {
  if (parametersSnapshot.isFailoverEnabledBoolean !== undefined) {
    return parametersSnapshot.isFailoverEnabledBoolean;
  }
  if (parametersSnapshot.optionsSnapshot?.isFailoverEnabledBoolean !== undefined) {
    return parametersSnapshot.optionsSnapshot.isFailoverEnabledBoolean;
  }
  return true;
};

const resolvePrimaryFallbackOutcomeAction = (
  primaryAttempt: IProviderAttemptResult,
): IInferenceResponse => {
  if (primaryAttempt.responseSnapshot !== undefined) {
    return primaryAttempt.responseSnapshot;
  }
  throw primaryAttempt.caughtError;
};

const buildRecoveredFailoverResponseAction = (
  recoveredResponse: IInferenceResponse,
  effectivePrimaryProvider: TPhysicalCognitiveProvider,
  candidateProviderLiteral: TPhysicalCognitiveProvider,
  attemptedProvidersCollection: readonly string[],
  correlationIdentifier: CorrelationIdentifier,
): IInferenceResponse => {
  emitFailoverSignalAction(
    'INFO',
    FAILOVER_RECOVERED_OPERATION_CODE,
    correlationIdentifier,
    `Conmutación cognitiva exitosa de [${effectivePrimaryProvider}] hacia [${candidateProviderLiteral}].`,
    'AI_PROVIDER_FAILOVER_RECOVERED',
    {
      primaryProviderLiteral: effectivePrimaryProvider,
      recoveredByProviderLiteral: candidateProviderLiteral,
      attemptedProvidersCollection,
    },
  );

  return enrichResponseMetadataAction(recoveredResponse, {
    isFailoverUsedBoolean: true,
    failoverFromProviderLiteral: effectivePrimaryProvider,
    failoverToProviderLiteral: candidateProviderLiteral,
    attemptedProvidersCollection,
  });
};

const executeFailoverChainAction = async (
  payloadSnapshot: unknown,
  effectivePrimaryProvider: TPhysicalCognitiveProvider,
  secondaryCandidatesCollection: readonly TPhysicalCognitiveProvider[],
  optionsSnapshot: IInferenceExecutionOptions,
  correlationIdentifier: CorrelationIdentifier,
  primaryAttempt: IProviderAttemptResult,
): Promise<IInferenceResponse> => {
  const secondaryOptionsSnapshot = buildSecondaryOptionsAction(
    optionsSnapshot,
    correlationIdentifier,
  );
  const attemptedProvidersCollection: string[] = [effectivePrimaryProvider];
  let latestDegradedResponse = primaryAttempt.responseSnapshot;
  let latestCaughtError = primaryAttempt.caughtError;

  for (const candidateProviderLiteral of secondaryCandidatesCollection) {
    attemptedProvidersCollection.push(candidateProviderLiteral);
    const candidateAttempt = await attemptSingleProviderAction(
      payloadSnapshot,
      candidateProviderLiteral,
      secondaryOptionsSnapshot,
      correlationIdentifier,
    );

    if (
      candidateAttempt.responseSnapshot !== undefined &&
      !isDegradedInferenceResponseAction(candidateAttempt.responseSnapshot)
    ) {
      return buildRecoveredFailoverResponseAction(
        candidateAttempt.responseSnapshot,
        effectivePrimaryProvider,
        candidateProviderLiteral,
        attemptedProvidersCollection,
        correlationIdentifier,
      );
    }

    latestDegradedResponse = candidateAttempt.responseSnapshot ?? latestDegradedResponse;
    latestCaughtError = candidateAttempt.caughtError ?? latestCaughtError;
  }

  emitFailoverSignalAction(
    'ERROR',
    FAILOVER_EXHAUSTED_OPERATION_CODE,
    correlationIdentifier,
    'Todos los proveedores cognitivos activos fallaron o devolvieron estado degradado.',
    'AI_PROVIDER_FAILOVER_EXHAUSTED',
    { primaryProviderLiteral: effectivePrimaryProvider, attemptedProvidersCollection },
  );

  if (latestDegradedResponse !== undefined) {
    return enrichResponseMetadataAction(latestDegradedResponse, {
      isFailoverAttemptedBoolean: true,
      failoverFromProviderLiteral: effectivePrimaryProvider,
      attemptedProvidersCollection,
    });
  }

  throw latestCaughtError;
};

/**
 * Ejecuta inferencia cognitiva con conmutación elástica sobre proveedores activos en entorno.
 */
export const ExecuteInferenceWithFailover = async (
  parametersSnapshot: IExecuteInferenceWithFailoverParameters,
): Promise<IInferenceResponse> => {
  const { payloadSnapshot, primaryProviderLiteral, optionsSnapshot } = parametersSnapshot;
  const correlationIdentifier = ResolveCorrelationIdentifier(
    optionsSnapshot?.correlationIdentifier,
  );
  const primaryOptionsSnapshot: IInferenceExecutionOptions = {
    ...optionsSnapshot,
    correlationIdentifier,
  };

  const activeProvidersChain = ResolveActiveCognitiveProvidersChain(primaryProviderLiteral);
  const effectivePrimaryProvider = activeProvidersChain[0] ?? 'GROQ';
  const secondaryCandidatesCollection = activeProvidersChain.slice(1);
  const primaryAttempt = await attemptSingleProviderAction(
    payloadSnapshot,
    primaryProviderLiteral,
    primaryOptionsSnapshot,
    correlationIdentifier,
  );

  if (
    primaryAttempt.responseSnapshot !== undefined &&
    !isDegradedInferenceResponseAction(primaryAttempt.responseSnapshot)
  ) {
    return primaryAttempt.responseSnapshot;
  }

  const isFailoverActiveBoolean = resolveFailoverEnabledBooleanAction(parametersSnapshot);
  if (!isFailoverActiveBoolean || secondaryCandidatesCollection.length === 0) {
    return resolvePrimaryFallbackOutcomeAction(primaryAttempt);
  }

  emitFailoverSignalAction(
    'WARNING',
    FAILOVER_TRIGGERED_OPERATION_CODE,
    correlationIdentifier,
    `Proveedor [${effectivePrimaryProvider}] degradado; activando failover sobre [${secondaryCandidatesCollection.join(', ')}].`,
    'AI_PROVIDER_FAILOVER_TRIGGERED',
    { primaryProviderLiteral: effectivePrimaryProvider, secondaryCandidatesCollection },
  );

  return await executeFailoverChainAction(
    payloadSnapshot,
    effectivePrimaryProvider,
    secondaryCandidatesCollection,
    primaryOptionsSnapshot,
    correlationIdentifier,
    primaryAttempt,
  );
};
