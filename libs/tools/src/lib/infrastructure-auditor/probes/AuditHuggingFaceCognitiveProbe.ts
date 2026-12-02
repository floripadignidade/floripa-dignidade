/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/AuditHuggingFaceCognitiveProbe.ts
 * @section Tools & Infrastructure - Hugging Face Router Cognitive Probe (Orchestrator)
 * @description Sonda encargada de auditar físicamente el token (`HUGGING_FACE_API_TOKEN`),
 * endpoint y modelo en Hugging Face Router bajo `TraceExecutionTime`.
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
import { ResolveHuggingFaceProbeConfiguration } from './atoms/ResolveHuggingFaceProbeConfiguration';
import { TriageHuggingFaceProbeResponse } from './atoms/TriageHuggingFaceProbeResponse';

const PROBE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'HUGGING_FACE_COGNITIVE_PROBE_ATOM',
);
const PROBE_EXECUTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_HUGGING_FACE_INFRASTRUCTURE_PROBE',
);
const CREDENTIALS_SKIPPED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'HUGGING_FACE_PROBE_CREDENTIALS_INVALID_OR_MISSING',
);
const NETWORK_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'HUGGING_FACE_PROBE_NETWORK_COLLAPSE',
);
const MAXIMUM_HUGGING_FACE_GATEWAY_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

/**
 * Audita activamente la autenticación y disponibilidad física de Hugging Face Router.
 */
export const AuditHuggingFaceCognitiveProbe = async (
  correlationIdentifierFallback?: string,
): Promise<IIndividualProviderAuditSnapshot> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const environmentMetadataSnapshot = GatherEnvironmentMetadata(correlationIdentifier);
  const configurationResolution = ResolveHuggingFaceProbeConfiguration(environmentMetadataSnapshot);

  if (!configurationResolution.isProbeReadyBoolean) {
    return BuildSkippedCognitiveProbeSnapshot({
      providerIdentifier: 'HUGGING_FACE_COGNITIVE_INFERENCE',
      targetEndpointUrlLiteral: configurationResolution.targetEndpointUrlLiteral,
      modelIdentifierLiteral: configurationResolution.modelIdentifierLiteral,
      hasValidSecretFormatBoolean: configurationResolution.hasValidSecretFormatBoolean,
      failureCodeLiteral:
        configurationResolution.failureCodeLiteral ?? 'MISSING_HUGGING_FACE_API_TOKEN',
      failureDescriptionLiteral:
        configurationResolution.failureDescriptionLiteral ??
        'Las credenciales de Hugging Face Router no están configuradas.',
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
          configurationResolution.targetEndpointUrlLiteral,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${configurationResolution.apiTokenSecret}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: configurationResolution.serializedProbeBodyLiteral,
            signal: AbortSignal.timeout(
              MAXIMUM_HUGGING_FACE_GATEWAY_TIMEOUT_IN_MILLISECONDS_QUANTITY,
            ),
          },
        );

        const executionLatencyInMillisecondsQuantity = Math.max(
          0,
          Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
        );

        return await TriageHuggingFaceProbeResponse(
          incomingNetworkResponse,
          executionLatencyInMillisecondsQuantity,
          configurationResolution.targetEndpointUrlLiteral,
          configurationResolution.modelIdentifierLiteral,
          correlationIdentifier,
        );
      } catch (caughtExecutionError: unknown) {
        return BuildNetworkCollapseCognitiveProbeSnapshot({
          caughtExecutionError,
          executionLatencyInMillisecondsQuantity: Math.max(
            0,
            Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
          ),
          providerIdentifier: 'HUGGING_FACE_COGNITIVE_INFERENCE',
          displayNameLiteral: 'Hugging Face Router',
          targetEndpointUrlLiteral: configurationResolution.targetEndpointUrlLiteral,
          modelIdentifierLiteral: configurationResolution.modelIdentifierLiteral,
          moduleIdentifierLiteral: PROBE_MODULE_IDENTIFIER,
          operationCodeLiteral: NETWORK_COLLAPSE_OPERATION_CODE,
          correlationIdentifier,
        });
      }
    },
  );
};
