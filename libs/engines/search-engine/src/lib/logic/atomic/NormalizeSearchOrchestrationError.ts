/**
 * @file libs/engines/search-engine/src/lib/logic/atomic/NormalizeSearchOrchestrationError.ts
 * @section Search Engine Logic - Search Error Normalizer (Atom)
 * @description Átomo encargado exclusivamente de normalizar excepciones inesperadas
 * durante la orquestación de búsqueda difusa, preservando `GlobalBaseException` ya
 * reportadas y protegiendo la privacidad LGPD al omitir consultas crudas en telemetría.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001 / LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

const ORCHESTRATION_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'SEARCH_ORCHESTRATION_COLLAPSE',
);

/**
 * Normaliza errores no controlados del orquestador de búsqueda hacia `GlobalBaseException`
 * sin duplicar reportes forenses ni exponer términos de búsqueda crudos.
 *
 * @param caughtExecutionError - Excepción cruda capturada en el bloque try/catch.
 * @param orchestratorModuleIdentifier - Identificador técnico del orquestador emisor.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad distribuida.
 * @param searchQueryLiteral - Cadena de búsqueda para calcular longitud métrica segura.
 * @returns {GlobalBaseException} Excepción normalizada lista para ser propagada.
 */
export const NormalizeSearchOrchestrationError = (
  caughtExecutionError: unknown,
  orchestratorModuleIdentifier: ModuleIdentifier,
  correlationIdentifier: CorrelationIdentifier,
  searchQueryLiteral: string,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const normalizedException = new InternalSystemException(
    'FALLO_CRITICO_EN_MOTOR_DE_BUSQUEDA_SRE',
    {
      originalErrorLiteral:
        caughtExecutionError instanceof Error
          ? caughtExecutionError.message
          : String(caughtExecutionError),
      correlationIdentifier,
    },
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: orchestratorModuleIdentifier,
    operationCodeLiteral: ORCHESTRATION_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Fallo crítico durante la ejecución del orquestador de búsqueda institucional.',
    semanticIntentTag: 'SEARCH_ENGINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      errorTraceLiteral: normalizedException.message,
      queryLengthQuantity: searchQueryLiteral.trim().length,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};
