/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/orchestrators/ExtractWorkbookData.ts
 * @section Financial Ingestion - Contextual Workbook Extractor (Orchestrator)
 * @description Orquestador encargado de la lectura y extracción contextual de matrices XLSX.
 * Coordina la lectura ExcelJS, identificación de cabeceras temporales, triaje fila por fila
 * y validación final Zod bajo trazabilidad SRE (`TelemetrySignalSchema`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type Row, Workbook, type Worksheet } from 'exceljs';

import { InternalSystemException } from '@floripa-dignidade/exceptions';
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

import { WORKBOOK_INGESTION_STANDARDS } from '../../constants/WorkbookIngestion.config';
import type { IMutableExtractionContext } from '../../schemas/ExtractionContext.schema';
import type { IProjectFinancialRecord } from '../../schemas/ProjectFinancialLedger.schema';
import { IdentifyMonthHeaders } from '../atoms/IdentifyMonthHeaders';
import { TriageContextualRow } from '../atoms/TriageContextualRow';
import { InitializeExtractionContext } from './atoms/InitializeExtractionContext';
import { ValidateExtractedBatchADN } from './atoms/ValidateExtractedBatchADN';

const ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'FINANCIAL_WORKBOOK_ORCHESTRATOR',
);
const EXTRACTION_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_WORKBOOK_INGESTION_TRANSACTION',
);
const EXTRACTION_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'WORKBOOK_EXTRACTION_SUCCESS',
);
const EXTRACTION_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'WORKBOOK_ORCHESTRATION_FAULT',
);

/**
 * @interface IExtractionParameters
 * @description Contrato inmutable de entrada para la extracción contextual de matrices XLSX.
 */
export interface IExtractionParameters {
  readonly absoluteFilePathLiteral: string;
  readonly organizationNameLiteral?: string;
  readonly projectNameLiteral?: string;
  readonly correlationIdentifier?: string;
}

const loadWorksheetFromDiskAction = async (absoluteFilePathLiteral: string): Promise<Worksheet> => {
  const workbookInstance = new Workbook();
  await workbookInstance.xlsx.readFile(absoluteFilePathLiteral);

  const targetWorksheetSnapshot: Worksheet | undefined = workbookInstance.worksheets[0];
  if (!targetWorksheetSnapshot) {
    throw new InternalSystemException('WORKSHEET_IDENTIFICATION_FAULT', {
      targetFileLiteral: absoluteFilePathLiteral,
    });
  }

  return targetWorksheetSnapshot;
};

const processWorksheetRowsAction = (
  targetWorksheetSnapshot: Worksheet,
  extractionContext: IMutableExtractionContext,
): void => {
  targetWorksheetSnapshot.eachRow((currentRowInstance: Row, rowNumberNumeric: number) => {
    TriageContextualRow(currentRowInstance, rowNumberNumeric, extractionContext);
  });
};

const handleWorkbookExtractionFailureAction = (
  caughtExecutionError: unknown,
  absoluteFilePathLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): InternalSystemException => {
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException =
    caughtExecutionError instanceof InternalSystemException
      ? caughtExecutionError
      : new InternalSystemException('FALLO_EN_EXTRACCION_DE_LIBRO_FINANCIERO_SRE', {
          originalErrorLiteral: errorDescriptionLiteral,
          correlationIdentifier,
        });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
    operationCodeLiteral: EXTRACTION_FAULT_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo crítico en el orquestador de ingesta financiera.',
    semanticIntentTag: 'DATA_PIPELINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      errorTraceLiteral: errorDescriptionLiteral,
      targetFileLiteral: absoluteFilePathLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Ejecuta la extracción purificada de partidas presupuestarias desde una matriz XLSX.
 *
 * @param parametersSnapshot - Ruta física del archivo y metadatos opcionales del convenio.
 * @returns {Promise<readonly IProjectFinancialRecord[]>} Lote financiero inmutable validado.
 * @throws {InternalSystemException} Si la lectura falla o el contenido incumple el contrato.
 */
export const ExtractWorkbookData = async (
  parametersSnapshot: IExtractionParameters,
): Promise<readonly IProjectFinancialRecord[]> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    ORCHESTRATOR_IDENTIFIER,
    EXTRACTION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<readonly IProjectFinancialRecord[]> => {
      try {
        const targetWorksheetSnapshot = await loadWorksheetFromDiskAction(
          parametersSnapshot.absoluteFilePathLiteral,
        );

        const monthHeadersMapping = IdentifyMonthHeaders(
          targetWorksheetSnapshot.getRow(WORKBOOK_INGESTION_STANDARDS.HEADER_ROW_INDEX_QUANTITY),
        );

        const extractionContextSnapshot = InitializeExtractionContext(
          monthHeadersMapping,
          correlationIdentifier,
          parametersSnapshot.organizationNameLiteral,
          parametersSnapshot.projectNameLiteral,
        );

        processWorksheetRowsAction(targetWorksheetSnapshot, extractionContextSnapshot);

        const validatedFinancialBatchSnapshot = ValidateExtractedBatchADN(
          extractionContextSnapshot.recordsCollection,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: EXTRACTION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Extracción física de matriz presupuestaria finalizada.',
          semanticIntentTag: 'FINANCIAL_DATA_ACQUISITION',
          contextMetadataSnapshot: Object.freeze({
            extractedRecordsQuantity: validatedFinancialBatchSnapshot.length,
            sourceFileLiteral: parametersSnapshot.absoluteFilePathLiteral,
          }),
        });

        return validatedFinancialBatchSnapshot;
      } catch (caughtExecutionError: unknown) {
        throw handleWorkbookExtractionFailureAction(
          caughtExecutionError,
          parametersSnapshot.absoluteFilePathLiteral,
          correlationIdentifier,
        );
      }
    },
  );
};
