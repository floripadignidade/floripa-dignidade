/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/MapIbgeToTerritorialEntity.ts
 * @section Territorial Logic - IBGE District Mapper (Atom)
 * @description Transforma un registro crudo de distrito del IBGE en una entidad
 * territorial certificada e inmutable (`ITerritorialEntity`), validando el contrato
 * externo con Zod, normalizando su toponimia y emitiendo trazas localizadas SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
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
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ResolveTerritorialDictionary } from '../../i18n/ResolveTerritorialDictionary';
import { IbgeDistrictRawResponseSchema } from '../../schemas/IbgeTerritorialProtocols.schema';
import type { ITerritorialEntity } from '../../schemas/TerritorialEntity.schema';
import { AssembleTerritorialEntity } from './AssembleTerritorialEntity';
import { SanitizeTerritoryName } from './SanitizeTerritoryName';

const MAPPER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'TERRITORIAL_IBGE_MAPPER_ORCHESTRATOR',
);
const PROTOCOL_VIOLATION_OPERATION_CODE = OperationCodeSchema.parse('IBGE_PROTOCOL_VIOLATION');
const NORMALIZATION_NOMINAL_OPERATION_CODE = OperationCodeSchema.parse(
  'IBGE_NORMALIZATION_NOMINAL',
);
const MAPPER_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('IBGE_MAPPER_INTERNAL_FAULT');

const handleMapperUnexpectedFailureAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const internalException = new InternalSystemException('FALLO_EN_MAPEO_TERRITORIAL', {
    originalErrorLiteral,
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: MAPPER_MODULE_IDENTIFIER,
    operationCodeLiteral: MAPPER_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Fallo inesperado al normalizar un registro territorial procedente del IBGE.',
    semanticIntentTag: 'TERRITORIAL_MAPPING_FAULT',
    contextMetadataSnapshot: Object.freeze({ originalErrorLiteral }),
  });

  ReportForensicException(internalException, correlationIdentifier);
  return internalException;
};

/**
 * Mapea y certifica un registro de distrito obtenido de la API de Localidades del IBGE.
 *
 * @param rawDistrictSnapshotSource - Registro crudo sin validar recibido del IBGE.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 * @returns {ITerritorialEntity} Entidad territorial normalizada, validada e inmutable.
 */
export const MapIbgeToTerritorialEntity = (
  rawDistrictSnapshotSource: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): ITerritorialEntity => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const dictionarySnapshot = ResolveTerritorialDictionary(localeIdentifier);
  const executionStartTimestampNumeric = globalThis.performance.now();

  try {
    const protocolValidationResult =
      IbgeDistrictRawResponseSchema.safeParse(rawDistrictSnapshotSource);

    if (!protocolValidationResult.success) {
      const validationIssuesCollection = protocolValidationResult.error.flatten();

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'CRITICAL',
        moduleIdentifierLiteral: MAPPER_MODULE_IDENTIFIER,
        operationCodeLiteral: PROTOCOL_VIOLATION_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: dictionarySnapshot.errors.ADN_CORRUPTION,
        semanticIntentTag: 'IBGE_CONTRACT_VIOLATION',
        contextMetadataSnapshot: Object.freeze({
          validationIssuesCollection,
          rawInputTypeLiteral: typeof rawDistrictSnapshotSource,
        }),
      });

      const validationException = new ValidationException(
        dictionarySnapshot.errors.ADN_CORRUPTION,
        { structuralIssuesCollection: validationIssuesCollection, correlationIdentifier },
      );

      ReportForensicException(validationException, correlationIdentifier);
      throw validationException;
    }

    const validatedRawDistrictSnapshot = protocolValidationResult.data;
    const officialTerritoryNameLiteral = SanitizeTerritoryName(validatedRawDistrictSnapshot.nome);

    const territorialEntitySnapshot = AssembleTerritorialEntity(
      {
        technicalIdentifierLiteral: validatedRawDistrictSnapshot.id.toString(),
        parentTerritoryIdentifierLiteral: validatedRawDistrictSnapshot.municipio.id.toString(),
        officialTerritoryNameLiteral,
        administrativeHierarchyLevelLiteral: 'DISTRICT',
      },
      correlationIdentifier,
    );

    const executionLatencyInMillisecondsQuantity = Math.max(
      0,
      globalThis.performance.now() - executionStartTimestampNumeric,
    );

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'DEBUG',
      moduleIdentifierLiteral: MAPPER_MODULE_IDENTIFIER,
      operationCodeLiteral: NORMALIZATION_NOMINAL_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: dictionarySnapshot.logs.DATA_NORMALIZED,
      executionLatencyInMillisecondsQuantity,
      semanticIntentTag: 'TERRITORIAL_DATA_INGESTION',
      contextMetadataSnapshot: Object.freeze({
        territoryIdentifier: territorialEntitySnapshot.territorialTechnicalIdentifier,
        officialNameLiteral: officialTerritoryNameLiteral,
      }),
    });

    return territorialEntitySnapshot;
  } catch (caughtExecutionError: unknown) {
    throw handleMapperUnexpectedFailureAction(caughtExecutionError, correlationIdentifier);
  }
};
