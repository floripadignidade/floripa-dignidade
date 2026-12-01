/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/LinkPmfExpenditureToSocialImpact.ts
 * @section Impact Analytics - Expenditure to Social Impact Linker (Orchestrator)
 * @description Orquestador encargado de cruzar la ejecución presupuestaria municipal
 * con los indicadores territoriales de impacto popular, validando eficiencia y anomalías
 * bajo trazabilidad SRE conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IExpenditureInput } from '../schemas/ExpenditureInput.schema';
import {
  type ISocialEfficiencyReport,
  SocialEfficiencyReportSchema,
} from '../schemas/SocialEfficiencyReport.schema';
import type { ITerritorialImpactReport } from '../schemas/TerritorialImpactReport.schema';
import { AssembleSocialEfficiencyReport } from './atomic/AssembleSocialEfficiencyReport';
import { CalculateSocialEfficiencyRatio } from './atomic/CalculateSocialEfficiencyRatio';
import { DetectSpendingAnomaly } from './atomic/DetectSpendingAnomaly';
import { IdentifyTerritorialApprovalScore } from './atomic/IdentifyTerritorialAprovalScore';

const CROSS_LINKER_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'SOCIAL_EFFICIENCY_CROSS_LINKER_ORCHESTRATOR',
);
const CROSS_LINK_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_SOCIAL_CORRELATION_CROSSING_TRANSACTION',
);
const CROSS_LINK_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'SOCIAL_EFFICIENCY_CROSS_LINK_NOMINAL',
);
const REPORT_DNA_CORRUPTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EFFICIENCY_REPORT_DNA_CORRUPTION',
);
const CROSS_LINK_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'SOCIAL_EFFICIENCY_CROSS_LINK_FAULT',
);

const certifySocialEfficiencySnapshotAction = (
  socialEfficiencySnapshot: ISocialEfficiencyReport,
  correlationIdentifier: CorrelationIdentifier,
): ISocialEfficiencyReport => {
  const validationResult = SocialEfficiencyReportSchema.safeParse(socialEfficiencySnapshot);

  if (!validationResult.success) {
    const validationIssuesCollection = validationResult.error.flatten();

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'CRITICAL',
      moduleIdentifierLiteral: CROSS_LINKER_IDENTIFIER,
      operationCodeLiteral: REPORT_DNA_CORRUPTION_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'El cruce de datos generó un reporte de eficiencia inválido.',
      semanticIntentTag: 'SOCIAL_EFFICIENCY_CONTRACT_CORRUPTION',
      contextMetadataSnapshot: Object.freeze({ issues: validationIssuesCollection }),
    });

    const validationException = new ValidationException(
      'CONTRATO_DE_EFICIENCIA_SOCIAL_CORRUPTO',
      Object.freeze({
        structuralIssuesCollection: validationIssuesCollection,
        correlationIdentifier,
      }),
    );
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return Object.freeze(validationResult.data);
};

const handleUnexpectedCrossLinkingFailureAction = (
  caughtExecutionError: unknown,
  expenditureIdentifierLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): InternalSystemException => {
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException = new InternalSystemException(
    'FALLO_EN_CRUZAMIENTO_DE_DATOS_SRE',
    Object.freeze({
      originalErrorLiteral: errorDescriptionLiteral,
      expenditureIdentifierLiteral,
      correlationIdentifier,
    }),
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: CROSS_LINKER_IDENTIFIER,
    operationCodeLiteral: CROSS_LINK_FAULT_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Fallo crítico durante el cruzamiento entre ejecución presupuestaria e impacto social.',
    semanticIntentTag: 'IMPACT_ENGINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      expenditureIdentifierLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
      errorTraceLiteral: errorDescriptionLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Cruza un registro de gasto con el mapa de impacto territorial para auditar su eficiencia social.
 *
 * @param expenditureInputSnapshot - Partida presupuestaria normalizada.
 * @param globalImpactReportSnapshot - Reporte de impacto territorial consolidado.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {Promise<ISocialEfficiencyReport>} Reporte de eficiencia validado e inmutable.
 * @throws {GlobalBaseException} Si falla la validación del reporte o la ejecución del cruce.
 */
export const LinkPmfExpenditureToSocialImpact = async (
  expenditureInputSnapshot: IExpenditureInput,
  globalImpactReportSnapshot: ITerritorialImpactReport,
  correlationIdentifierFallback?: string,
): Promise<ISocialEfficiencyReport> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    CROSS_LINKER_IDENTIFIER,
    CROSS_LINK_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ISocialEfficiencyReport> => {
      try {
        const { trustScoreNumeric, territoryNameLiteral } = IdentifyTerritorialApprovalScore(
          expenditureInputSnapshot.targetTerritoryIdentifier,
          globalImpactReportSnapshot,
        );

        const efficiencyIndexNumeric = CalculateSocialEfficiencyRatio(
          expenditureInputSnapshot.totalExecutedAmountNumeric,
          trustScoreNumeric,
        );
        const isAnomalyDetectedBoolean = DetectSpendingAnomaly(
          expenditureInputSnapshot.totalExecutedAmountNumeric,
          trustScoreNumeric,
        );

        const sealedEfficiencyReport = certifySocialEfficiencySnapshotAction(
          AssembleSocialEfficiencyReport({
            expenditureIdentifier: expenditureInputSnapshot.expenditureIdentifier,
            ibgeIdentifier: expenditureInputSnapshot.targetTerritoryIdentifier,
            territoryNameLiteral,
            executedAmountNumeric: expenditureInputSnapshot.totalExecutedAmountNumeric,
            communityTrustScoreNumeric: trustScoreNumeric,
            efficiencyIndexNumeric,
            isAnomalyDetectedBoolean,
          }),
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isAnomalyDetectedBoolean ? 'WARNING' : 'INFO',
          moduleIdentifierLiteral: CROSS_LINKER_IDENTIFIER,
          operationCodeLiteral: CROSS_LINK_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Cruce de eficiencia social completado exitosamente.',
          semanticIntentTag: 'CROSS_DATA_CORRELATION',
          contextMetadataSnapshot: Object.freeze({
            efficiencyIndexNumeric,
            isAnomalyDetectedBoolean,
            territoryLiteral: territoryNameLiteral,
          }),
        });

        return sealedEfficiencyReport;
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        throw handleUnexpectedCrossLinkingFailureAction(
          caughtExecutionError,
          expenditureInputSnapshot.expenditureIdentifier,
          correlationIdentifier,
        );
      }
    },
  );
};
