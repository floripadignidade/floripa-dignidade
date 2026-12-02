/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/BuildCognitiveProbeOutcomeSnapshot.ts
 * @section Infrastructure Auditor - Cognitive Probe Outcome Builders (Atom)
 * @description Átomos DRY compartidos por las sondas cognitivas para construir snapshots
 * de omisión por credenciales y de fallo de transporte de red con telemetría SRE uniforme.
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
} from '@floripa-dignidade/telemetry';

import {
  type IIndividualProviderAuditSnapshot,
  IndividualProviderAuditSnapshotSchema,
  type TInfrastructureProviderIdentifier,
} from '../../schemas/CloudInfrastructureAuditReport.schema';

export interface ISkippedCognitiveProbeParameters {
  readonly providerIdentifier: TInfrastructureProviderIdentifier;
  readonly targetEndpointUrlLiteral: string;
  readonly modelIdentifierLiteral: string;
  readonly hasValidSecretFormatBoolean: boolean;
  readonly failureCodeLiteral: string;
  readonly failureDescriptionLiteral: string;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly operationCodeLiteral: OperationCode;
  readonly correlationIdentifier: string;
}

export interface INetworkCollapseCognitiveProbeParameters {
  readonly caughtExecutionError: unknown;
  readonly executionLatencyInMillisecondsQuantity: number;
  readonly providerIdentifier: TInfrastructureProviderIdentifier;
  readonly displayNameLiteral: string;
  readonly targetEndpointUrlLiteral: string;
  readonly modelIdentifierLiteral: string;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly operationCodeLiteral: OperationCode;
  readonly correlationIdentifier: string;
}

/**
 * Construye el snapshot certificado de omisión cuando faltan credenciales o son inválidas.
 */
export const BuildSkippedCognitiveProbeSnapshot = (
  parametersSnapshot: ISkippedCognitiveProbeParameters,
): IIndividualProviderAuditSnapshot => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: parametersSnapshot.moduleIdentifierLiteral,
    operationCodeLiteral: parametersSnapshot.operationCodeLiteral,
    correlationIdentifier: parametersSnapshot.correlationIdentifier,
    messageContentLiteral: parametersSnapshot.failureDescriptionLiteral,
    semanticIntentTag: 'INFRASTRUCTURE_PROBE_SKIPPED',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifier: parametersSnapshot.providerIdentifier,
      failureCodeLiteral: parametersSnapshot.failureCodeLiteral,
      targetEndpointUrlLiteral: parametersSnapshot.targetEndpointUrlLiteral,
      modelIdentifierLiteral: parametersSnapshot.modelIdentifierLiteral,
    }),
  });

  return Object.freeze(
    IndividualProviderAuditSnapshotSchema.parse({
      providerIdentifier: parametersSnapshot.providerIdentifier,
      probeStatusLiteral: 'UNCONFIGURED_CREDENTIALS',
      executionLatencyInMillisecondsQuantity: 0,
      statusDescriptionLiteral: parametersSnapshot.failureDescriptionLiteral,
      endpointTargetLiteral: parametersSnapshot.targetEndpointUrlLiteral,
      hasValidSecretFormatBoolean: parametersSnapshot.hasValidSecretFormatBoolean,
      diagnosticErrorLiteral: parametersSnapshot.failureCodeLiteral,
    }),
  );
};

/**
 * Registra fallo crítico de red o timeout y retorna snapshot certificado `UNREACHABLE_FAILURE`.
 */
export const BuildNetworkCollapseCognitiveProbeSnapshot = (
  parametersSnapshot: INetworkCollapseCognitiveProbeParameters,
): IIndividualProviderAuditSnapshot => {
  const errorDescriptionLiteral =
    parametersSnapshot.caughtExecutionError instanceof Error
      ? parametersSnapshot.caughtExecutionError.message
      : String(parametersSnapshot.caughtExecutionError);

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: parametersSnapshot.moduleIdentifierLiteral,
    operationCodeLiteral: parametersSnapshot.operationCodeLiteral,
    correlationIdentifier: parametersSnapshot.correlationIdentifier,
    messageContentLiteral: `Fallo de red al conectar con ${parametersSnapshot.displayNameLiteral}: ${errorDescriptionLiteral}`,
    executionLatencyInMillisecondsQuantity:
      parametersSnapshot.executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'INFRASTRUCTURE_NETWORK_COLLAPSE',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifier: parametersSnapshot.providerIdentifier,
      errorDescriptionLiteral,
      targetEndpointUrlLiteral: parametersSnapshot.targetEndpointUrlLiteral,
      modelIdentifierLiteral: parametersSnapshot.modelIdentifierLiteral,
    }),
  });

  return Object.freeze(
    IndividualProviderAuditSnapshotSchema.parse({
      providerIdentifier: parametersSnapshot.providerIdentifier,
      probeStatusLiteral: 'UNREACHABLE_FAILURE',
      executionLatencyInMillisecondsQuantity:
        parametersSnapshot.executionLatencyInMillisecondsQuantity,
      statusDescriptionLiteral: `Incapaz de alcanzar ${parametersSnapshot.displayNameLiteral} (${parametersSnapshot.modelIdentifierLiteral}): ${errorDescriptionLiteral}`,
      endpointTargetLiteral: parametersSnapshot.targetEndpointUrlLiteral,
      hasValidSecretFormatBoolean: true,
      diagnosticErrorLiteral: errorDescriptionLiteral,
    }),
  );
};
