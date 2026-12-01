/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/ProcessTerritorialBatch.ts
 * @section Territorial Logic - Batch Processing Atom
 * @description Átomo encargado de la normalización resiliente de colecciones
 * territoriales provenientes del IBGE. Implementa la estrategia "Process-or-Skip",
 * aislando registros corruptos sin interrumpir el procesamiento del lote completo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad y Resiliencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import type { IIbgeDistrictCollection } from '../../schemas/IbgeTerritorialProtocols.schema';
import type {
  ITerritorialEntity,
  TTerritorialTechnicalIdentifier,
} from '../../schemas/TerritorialEntity.schema';
import { MapIbgeToTerritorialEntity } from './MapIbgeToTerritorialEntity';

/**
 * Snapshot inmutable del resultado del procesamiento por lote territorial.
 */
export interface IBatchProcessingResult {
  readonly normalizedEntitiesCollection: readonly ITerritorialEntity[];
  readonly failedRecordsCountQuantity: number;
}

const ATOM_IDENTIFIER = ModuleIdentifierSchema.parse('TERRITORIAL_BATCH_PROCESSOR_ATOM');
const DISTRICT_MAPPING_FAULT_OPERATION_CODE = OperationCodeSchema.parse(
  'INDIVIDUAL_DISTRICT_MAPPING_FAULT',
);
const RawDistrictRecordSchema = z.record(z.string(), z.unknown());

const extractSafeDistrictMetadata = (
  rawDistrictSnapshot: unknown,
): { readonly sourceDistrictNameLiteral: string; readonly sourceDistrictIdLiteral: string } => {
  const parsedRecordResult = RawDistrictRecordSchema.safeParse(rawDistrictSnapshot);

  if (!parsedRecordResult.success) {
    return {
      sourceDistrictNameLiteral: 'UNKNOWN_DISTRICT',
      sourceDistrictIdLiteral: 'UNKNOWN_ID',
    };
  }

  const recordSnapshot = parsedRecordResult.data;

  return {
    sourceDistrictNameLiteral:
      typeof recordSnapshot['nome'] === 'string' ? recordSnapshot['nome'] : 'UNKNOWN_DISTRICT',
    sourceDistrictIdLiteral:
      recordSnapshot['id'] !== undefined && recordSnapshot['id'] !== null
        ? String(recordSnapshot['id'])
        : 'UNKNOWN_ID',
  };
};

/**
 * Procesa una colección de distritos del IBGE aplicando aislamiento de fallos por registro.
 *
 * @param rawIbgeDistrictsCollectionSnapshot - Datos crudos del proveedor externo.
 * @param parentMunicipalityIdentifier - Identificador técnico del municipio raíz.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 * @returns {IBatchProcessingResult} Entidades normalizadas y conteo de fallos aislados.
 */
export const ProcessTerritorialBatch = (
  rawIbgeDistrictsCollectionSnapshot: IIbgeDistrictCollection,
  parentMunicipalityIdentifier: TTerritorialTechnicalIdentifier,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): IBatchProcessingResult => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const normalizedEntitiesCollection: ITerritorialEntity[] = [];
  let failedRecordsCountQuantity = 0;

  for (const rawDistrictSnapshot of rawIbgeDistrictsCollectionSnapshot) {
    try {
      const mappedEntitySnapshot = MapIbgeToTerritorialEntity(
        rawDistrictSnapshot,
        correlationIdentifier,
        localeIdentifier,
      );

      normalizedEntitiesCollection.push(
        Object.freeze({
          ...mappedEntitySnapshot,
          parentTerritoryIdentifier: parentMunicipalityIdentifier,
        }),
      );
    } catch (caughtMappingError: unknown) {
      failedRecordsCountQuantity += 1;

      const { sourceDistrictNameLiteral, sourceDistrictIdLiteral } =
        extractSafeDistrictMetadata(rawDistrictSnapshot);
      const errorDescriptionLiteral =
        caughtMappingError instanceof Error
          ? caughtMappingError.message
          : String(caughtMappingError);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'WARNING',
        moduleIdentifierLiteral: ATOM_IDENTIFIER,
        operationCodeLiteral: DISTRICT_MAPPING_FAULT_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral:
          'Error al procesar un distrito específico; el procesamiento por lotes continúa.',
        semanticIntentTag: 'TERRITORIAL_DISTRICT_MAPPING_WARNING',
        contextMetadataSnapshot: Object.freeze({
          errorTraceLiteral: errorDescriptionLiteral,
          sourceDistrictNameLiteral,
          sourceDistrictIdLiteral,
        }),
      });
    }
  }

  return Object.freeze({
    normalizedEntitiesCollection: Object.freeze(normalizedEntitiesCollection),
    failedRecordsCountQuantity,
  });
};
