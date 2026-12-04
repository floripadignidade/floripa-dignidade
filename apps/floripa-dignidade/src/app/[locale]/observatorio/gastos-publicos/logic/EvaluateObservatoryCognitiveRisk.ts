/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/EvaluateObservatoryCognitiveRisk.ts
 * @section Observatory Logic - Live Cognitive Risk Evaluator (Server Atom)
 * @description Conecta `@floripa-dignidade/health-analysis-engine` (`BrainOrchestrator`
 * sobre Groq Cloud `openai/gpt-oss-120b` con failover elástico) para auditar riesgos
 * presupuestarios agregados sin enviar PII hacia proveedores externos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Server-Only).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import type { IPublicExpenditure, TSupportedLocale } from '@floripa-dignidade/contracts';
import {
  BrainOrchestrator,
  ResolveDefaultCognitiveProvider,
} from '@floripa-dignidade/health-analysis-engine';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import type { IObservatoryMetricsResult } from './CalculateObservatoryMetrics';

export type TObservatoryCognitiveRiskTierLiteral = 'LOW' | 'MODERATE' | 'ELEVATED';

export interface IObservatoryCognitiveRiskSnapshot {
  readonly riskTierLiteral: TObservatoryCognitiveRiskTierLiteral;
  readonly confidenceScoreNumeric: number;
  readonly providerLabelLiteral: string;
  readonly modelIdentifierLiteral: string;
  readonly summaryObservationLiteral: string;
  readonly isLiveInferenceBoolean: boolean;
}

const RISK_EVALUATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'OBSERVATORY_COGNITIVE_RISK_EVALUATOR',
);
const RISK_EVALUATED_OPERATION_CODE = OperationCodeSchema.parse('OBSERVATORY_AI_RISK_EVALUATED');
const RISK_FALLBACK_OPERATION_CODE = OperationCodeSchema.parse('OBSERVATORY_AI_RISK_FALLBACK');

const StructuredRiskVerdictSchema = z
  .object({
    riskTierLiteral: z.enum(['LOW', 'MODERATE', 'ELEVATED']),
    summaryLiteral: z.string().trim().min(5).max(240),
  })
  .readonly();

const buildDeterministicFallbackSnapshotAction = (
  metricsSnapshot: IObservatoryMetricsResult,
  fallbackSummaryLiteral: string,
): IObservatoryCognitiveRiskSnapshot => {
  const riskTierLiteral: TObservatoryCognitiveRiskTierLiteral =
    metricsSnapshot.anomalyCountQuantity > 0 ? 'ELEVATED' : 'LOW';

  return Object.freeze({
    riskTierLiteral,
    confidenceScoreNumeric: 0.85,
    providerLabelLiteral: 'DETERMINISTIC_ENGINE',
    modelIdentifierLiteral: 'baseline-guard',
    summaryObservationLiteral: fallbackSummaryLiteral,
    isLiveInferenceBoolean: false,
  });
};

const extractStructuredVerdictAction = (
  rawMetadata: Readonly<Record<string, unknown>>,
  rawObservationLiteral: string,
): z.infer<typeof StructuredRiskVerdictSchema> | null => {
  const metadataOutputCandidate = rawMetadata['structuredJsonOutput'];
  if (metadataOutputCandidate !== undefined) {
    const parsedFromMetadata = StructuredRiskVerdictSchema.safeParse(metadataOutputCandidate);
    if (parsedFromMetadata.success) {
      return parsedFromMetadata.data;
    }
  }

  try {
    const parsedJson = JSON.parse(rawObservationLiteral.trim()) as unknown;
    const parsedFromText = StructuredRiskVerdictSchema.safeParse(parsedJson);
    return parsedFromText.success ? parsedFromText.data : null;
  } catch {
    return null;
  }
};

/**
 * Ejecuta auditoría cognitiva en vivo sobre métricas agregadas libres de PII.
 */
export const EvaluateObservatoryCognitiveRisk = async (
  metricsSnapshot: IObservatoryMetricsResult,
  fiscalRecordsCollection: readonly IPublicExpenditure[],
  localeIdentifier: TSupportedLocale,
  fallbackSummaryLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IObservatoryCognitiveRiskSnapshot> => {
  const activeProviderLiteral = ResolveDefaultCognitiveProvider();
  const distinctFunctionsCountQuantity = new Set(
    fiscalRecordsCollection.map((recordItem) => recordItem.functionalCategory.functionNameLiteral),
  ).size;

  const aggregatedPromptPayload = {
    sourceModule: 'OBSERVATORY_FISCAL_DASHBOARD',
    diagnosticContext: JSON.stringify({
      localeIdentifier,
      totalAuditedAmountBrlNumeric: Math.round(metricsSnapshot.totalAuditedAmountNumeric),
      recordsCountQuantity: metricsSnapshot.recordsCountQuantity,
      anomalyCountQuantity: metricsSnapshot.anomalyCountQuantity,
      uniqueTerritoriesCountQuantity: metricsSnapshot.uniqueTerritoriesCountQuantity,
      distinctFunctionsCountQuantity,
      responseContract: {
        riskTierLiteral: 'LOW | MODERATE | ELEVATED',
        summaryLiteral: 'Concise <= 180 char fiscal risk summary in locale language without PII',
      },
    }),
    latencyInMilliseconds: 0,
    errorCode: 'OBSERVATORY_LIVE_AUDIT',
    preferredModelIdentifier: 'openai/gpt-oss-120b',
    localeIdentifier,
    responseMimeTypeLiteral: 'application/json' as const,
  };

  try {
    const inferenceResponse = await BrainOrchestrator(
      aggregatedPromptPayload,
      activeProviderLiteral,
      correlationIdentifier,
      {
        correlationIdentifier,
        localeIdentifier,
        responseMimeTypeLiteral: 'application/json',
        isFailoverEnabledBoolean: true,
      },
    );

    const parsedVerdict = extractStructuredVerdictAction(
      inferenceResponse.metadata,
      inferenceResponse.observation,
    );
    const providerUsedLiteral =
      typeof inferenceResponse.metadata['providerUsed'] === 'string'
        ? inferenceResponse.metadata['providerUsed']
        : activeProviderLiteral;
    const modelUsedLiteral =
      typeof inferenceResponse.metadata['modelIdentifier'] === 'string'
        ? inferenceResponse.metadata['modelIdentifier']
        : 'openai/gpt-oss-120b';

    if (inferenceResponse.confidenceScore <= 0 || parsedVerdict === null) {
      return buildDeterministicFallbackSnapshotAction(metricsSnapshot, fallbackSummaryLiteral);
    }

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: RISK_EVALUATOR_MODULE_IDENTIFIER,
      operationCodeLiteral: RISK_EVALUATED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: `Evaluación cognitiva en vivo completada vía [${providerUsedLiteral}].`,
      semanticIntentTag: 'OBSERVATORY_COGNITIVE_RISK_AUDITED',
      contextMetadataSnapshot: Object.freeze({
        providerUsedLiteral,
        modelUsedLiteral,
        riskTierLiteral: parsedVerdict.riskTierLiteral,
        confidenceScoreNumeric: inferenceResponse.confidenceScore,
      }),
    });

    return Object.freeze({
      riskTierLiteral: parsedVerdict.riskTierLiteral,
      confidenceScoreNumeric: inferenceResponse.confidenceScore,
      providerLabelLiteral: providerUsedLiteral,
      modelIdentifierLiteral: modelUsedLiteral,
      summaryObservationLiteral: parsedVerdict.summaryLiteral,
      isLiveInferenceBoolean: true,
    });
  } catch {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: RISK_EVALUATOR_MODULE_IDENTIFIER,
      operationCodeLiteral: RISK_FALLBACK_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Inferencia cognitiva degradada; activado respaldo determinista local.',
      semanticIntentTag: 'OBSERVATORY_COGNITIVE_RISK_FALLBACK',
      contextMetadataSnapshot: Object.freeze({ activeProviderLiteral }),
    });

    return buildDeterministicFallbackSnapshotAction(metricsSnapshot, fallbackSummaryLiteral);
  }
};
