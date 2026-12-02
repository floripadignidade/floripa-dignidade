/**
 * @file libs/tools/src/lib/infrastructure-auditor/atoms/CalculateInfrastructureAuditMetrics.ts
 * @section Infrastructure Auditor - SRE Metrics Calculation Atom
 * @description Átomo de lógica pura encargado de computar las estadísticas consolidadas
 * de disponibilidad, salud y estado operacional para los proveedores activos auditados,
 * evaluando la resiliencia elástica del grupo cognitivo (donde al menos un motor operativo
 * garantiza la operatividad del ecosistema).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type {
  IIndividualProviderAuditSnapshot,
  TInfrastructureProviderIdentifier,
  TProbeExecutionStatus,
} from '../schemas/CloudInfrastructureAuditReport.schema';

/**
 * @interface ICalculatedInfrastructureMetricsSnapshot
 * @description Métricas consolidadas e inmutables de la auditoría de infraestructura.
 */
export interface ICalculatedInfrastructureMetricsSnapshot {
  readonly totalTestedProvidersQuantity: number;
  readonly healthyProvidersCountQuantity: number;
  readonly compromisedProvidersCountQuantity: number;
  readonly isInfrastructureFullyOperationalBoolean: boolean;
}

const COGNITIVE_PROVIDER_IDENTIFIERS_SET: ReadonlySet<TInfrastructureProviderIdentifier> =
  new Set<TInfrastructureProviderIdentifier>([
    'GROQ_COGNITIVE_INFERENCE',
    'OPENROUTER_COGNITIVE_INFERENCE',
    'GOOGLE_GEMINI_COGNITIVE_INFERENCE',
    'HUGGING_FACE_COGNITIVE_INFERENCE',
  ]);

const isHealthyOperationalStatusBoolean = (probeStatusLiteral: TProbeExecutionStatus): boolean =>
  probeStatusLiteral === 'NOMINAL_OPERATIONAL' || probeStatusLiteral === 'DEGRADED_LATENCY';

const isCompromisedStatusBoolean = (probeStatusLiteral: TProbeExecutionStatus): boolean =>
  probeStatusLiteral === 'UNREACHABLE_FAILURE' || probeStatusLiteral === 'AUTHENTICATION_REJECTED';

/**
 * Calcula las métricas de fiabilidad a partir de los snapshots individuales de las sondas,
 * considerando que el grupo cognitivo opera como un grupo elástico de failover donde
 * la disponibilidad de al menos un proveedor nominal garantiza la operatividad del sistema.
 *
 * @param probesResultsCollection - Matriz inmutable de diagnósticos emitidos por las sondas.
 * @returns {ICalculatedInfrastructureMetricsSnapshot} Métricas consolidadas selladas.
 */
export const CalculateInfrastructureAuditMetrics = (
  probesResultsCollection: readonly IIndividualProviderAuditSnapshot[],
): ICalculatedInfrastructureMetricsSnapshot => {
  const totalTestedProvidersQuantity = probesResultsCollection.length;

  const coreProbesCollection = probesResultsCollection.filter(
    (individualProbeSnapshot) =>
      !COGNITIVE_PROVIDER_IDENTIFIERS_SET.has(individualProbeSnapshot.providerIdentifier),
  );

  const cognitiveProbesCollection = probesResultsCollection.filter((individualProbeSnapshot) =>
    COGNITIVE_PROVIDER_IDENTIFIERS_SET.has(individualProbeSnapshot.providerIdentifier),
  );

  const isCoreInfrastructureOperationalBoolean =
    coreProbesCollection.length > 0 &&
    coreProbesCollection.every((probeSnapshot) =>
      isHealthyOperationalStatusBoolean(probeSnapshot.probeStatusLiteral),
    );

  const isCognitiveInfrastructureOperationalBoolean =
    cognitiveProbesCollection.length > 0 &&
    cognitiveProbesCollection.some((probeSnapshot) =>
      isHealthyOperationalStatusBoolean(probeSnapshot.probeStatusLiteral),
    );

  const isInfrastructureFullyOperationalBoolean =
    totalTestedProvidersQuantity > 0 &&
    isCoreInfrastructureOperationalBoolean &&
    isCognitiveInfrastructureOperationalBoolean;

  const healthyProvidersCountQuantity = probesResultsCollection.filter((individualProbeSnapshot) =>
    isHealthyOperationalStatusBoolean(individualProbeSnapshot.probeStatusLiteral),
  ).length;

  const compromisedProvidersCountQuantity = isInfrastructureFullyOperationalBoolean
    ? 0
    : probesResultsCollection.filter((individualProbeSnapshot) =>
        isCompromisedStatusBoolean(individualProbeSnapshot.probeStatusLiteral),
      ).length;

  return Object.freeze({
    totalTestedProvidersQuantity,
    healthyProvidersCountQuantity,
    compromisedProvidersCountQuantity,
    isInfrastructureFullyOperationalBoolean,
  });
};
