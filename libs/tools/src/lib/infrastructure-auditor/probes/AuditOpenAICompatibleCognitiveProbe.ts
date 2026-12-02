/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/AuditOpenAICompatibleCognitiveProbe.ts
 * @section Tools & Infrastructure - Unified OpenAI-Compatible Cognitive Probe (Orchestrator)
 * @description Sonda DRY para auditar en vivo Groq Cloud y OpenRouter bajo
 * `TraceExecutionTime` y `AbortSignal.timeout`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';
import {
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IIndividualProviderAuditSnapshot } from '../schemas/CloudInfrastructureAuditReport.schema';
import {
  BuildNetworkCollapseCognitiveProbeSnapshot,
  BuildSkippedCognitiveProbeSnapshot,
} from './atoms/BuildCognitiveProbeOutcomeSnapshot';
import {
  ResolveOpenAICompatibleProbeConfiguration,
  type TOpenAICompatibleAuditProviderLiteral,
} from './atoms/ResolveOpenAICompatibleProbeConfiguration';
import { TriageOpenAICompatibleProbeResponse } from './atoms/TriageOpenAICompatibleProbeResponse';

const PROBE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'OPENAI_COMPATIBLE_COGNITIVE_PROBE',
);
const PROBE_EXECUTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_OPENAI_COMPATIBLE_PROBE',
);
const CREDENTIALS_SKIPPED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_PROBE_SKIPPED',
);
const NETWORK_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_PROBE_NETWORK_COLLAPSE',
);

/**
 * Audita físicamente la autenticación y disponibilidad de Groq Cloud u OpenRouter.
 */
export const AuditOpenAICompatibleCognitiveProbe = async (
  providerLiteral: TOpenAICompatibleAuditProviderLiteral,
  correlationIdentifierFallback?: string,
): Promise<IIndividualProviderAuditSnapshot> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const environmentMetadataSnapshot = GatherEnvironmentMetadata(correlationIdentifier);
  const configurationSnapshot = ResolveOpenAICompatibleProbeConfiguration(
    providerLiteral,
    environmentMetadataSnapshot,
  );

  if (!configurationSnapshot.isProbeReadyBoolean) {
    return BuildSkippedCognitiveProbeSnapshot({
      providerIdentifier: configurationSnapshot.providerIdentifier,
      targetEndpointUrlLiteral: configurationSnapshot.targetEndpointUrlLiteral,
      modelIdentifierLiteral: configurationSnapshot.modelIdentifierLiteral,
      hasValidSecretFormatBoolean: configurationSnapshot.hasValidSecretFormatBoolean,
      failureCodeLiteral:
        configurationSnapshot.failureCodeLiteral ?? 'MISSING_COGNITIVE_CREDENTIALS',
      failureDescriptionLiteral:
        configurationSnapshot.failureDescriptionLiteral ??
        `Credenciales ausentes para ${configurationSnapshot.displayNameLiteral}.`,
      moduleIdentifierLiteral: PROBE_MODULE_IDENTIFIER,
      operationCodeLiteral: CREDENTIALS_SKIPPED_OPERATION_CODE,
      correlationIdentifier,
    });
  }

  return await TraceExecutionTime(
    PROBE_MODULE_IDENTIFIER,
    PROBE_EXECUTION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IIndividualProviderAuditSnapshot> => {
      const executionStartTimestampNumeric = globalThis.performance.now();

      try {
        const incomingNetworkResponse = await fetch(
          configurationSnapshot.targetEndpointUrlLiteral,
          {
            method: 'POST',
            headers: { ...configurationSnapshot.requestHeadersSnapshot },
            body: configurationSnapshot.serializedProbeBodyLiteral,
            signal: AbortSignal.timeout(configurationSnapshot.timeoutInMillisecondsQuantity),
          },
        );

        const executionLatencyInMillisecondsQuantity = Math.max(
          0,
          Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
        );

        return await TriageOpenAICompatibleProbeResponse(
          incomingNetworkResponse,
          executionLatencyInMillisecondsQuantity,
          configurationSnapshot.providerIdentifier,
          configurationSnapshot.displayNameLiteral,
          configurationSnapshot.targetEndpointUrlLiteral,
          configurationSnapshot.modelIdentifierLiteral,
          correlationIdentifier,
        );
      } catch (caughtExecutionError: unknown) {
        return BuildNetworkCollapseCognitiveProbeSnapshot({
          caughtExecutionError,
          executionLatencyInMillisecondsQuantity: Math.max(
            0,
            Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
          ),
          providerIdentifier: configurationSnapshot.providerIdentifier,
          displayNameLiteral: configurationSnapshot.displayNameLiteral,
          targetEndpointUrlLiteral: configurationSnapshot.targetEndpointUrlLiteral,
          modelIdentifierLiteral: configurationSnapshot.modelIdentifierLiteral,
          moduleIdentifierLiteral: PROBE_MODULE_IDENTIFIER,
          operationCodeLiteral: NETWORK_COLLAPSE_OPERATION_CODE,
          correlationIdentifier,
        });
      }
    },
  );
};
