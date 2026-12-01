/**
 * @file libs/modules/territorial-engine/src/lib/schemas/TerritorialEntity.schema.ts
 * @section Territorial Contracts - Normalized Entity Schema (SSOT)
 * @description Define el contrato maestro inmutable para las entidades geográficas
 * normalizadas del ecosistema, reutilizando `TerritorialTechnicalIdentifierSchema` de
 * `@floripa-dignidade/contracts` y manteniendo paridad estricta de longitudes con
 * `public.territorial_master_data`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad e Integridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  TerritorialTechnicalIdentifierSchema,
  type TTerritorialTechnicalIdentifier,
} from '@floripa-dignidade/contracts';

export { TerritorialTechnicalIdentifierSchema };
export type { TTerritorialTechnicalIdentifier };

/**
 * Identificador territorial acotado a `VARCHAR(32)` de `public.territorial_master_data`.
 */
export const BoundedTerritorialTechnicalIdentifierSchema =
  TerritorialTechnicalIdentifierSchema.refine(
    (identifierLiteral: string) => identifierLiteral.length <= 32,
    { message: 'TERRITORIAL_IDENTIFIER_EXCEEDS_MAX_LENGTH' },
  );

/**
 * Jerarquía administrativa de jurisdicción territorial.
 */
export const AdministrativeHierarchySchema = z
  .enum(['MUNICIPALITY', 'DISTRICT', 'NEIGHBORHOOD'])
  .describe('Nivel de jurisdicción administrativa del nodo territorial.');

export type TAdministrativeHierarchy = z.infer<typeof AdministrativeHierarchySchema>;

/**
 * Coordenadas geográficas decimales inmutables del centroide territorial.
 */
export const GeographicCoordinatesSchema = z
  .object({
    latitudeNumeric: z
      .number()
      .min(-90)
      .max(90)
      .describe('Latitud decimal capturada para el centroide del territorio.'),
    longitudeNumeric: z
      .number()
      .min(-180)
      .max(180)
      .describe('Longitud decimal capturada para el centroide del territorio.'),
  })
  .readonly()
  .describe('Coordenadas geográficas decimales inmutables.');

export type TGeographicCoordinates = z.infer<typeof GeographicCoordinatesSchema>;

/**
 * Contrato maestro inmutable para entidades territoriales normalizadas.
 */
export const TerritorialEntitySchema = z
  .object({
    territorialTechnicalIdentifier: BoundedTerritorialTechnicalIdentifierSchema.describe(
      'Identificador técnico IBGE acotado a 32 caracteres.',
    ),
    parentTerritoryIdentifier: BoundedTerritorialTechnicalIdentifierSchema.nullable().describe(
      'Referencia al territorio superior en la jerarquía administrativa.',
    ),
    officialTerritoryNameLiteral: z
      .string()
      .trim()
      .min(2, { message: 'TERRITORIAL_INVALID_TERRITORY_NAME' })
      .max(160, { message: 'TERRITORIAL_NAME_EXCEEDS_MAX_LENGTH' })
      .transform((valueLiteral: string) => valueLiteral.toUpperCase())
      .describe('Denominación oficial normalizada en mayúsculas ASCII (máx. 160 caracteres).'),
    administrativeHierarchyLevel: AdministrativeHierarchySchema,
    geographicCentroidMetadata: GeographicCoordinatesSchema.optional().describe(
      'Centroide geográfico opcional para mapas de calor e impacto.',
    ),
    contentIntegrityHashFingerprint: z
      .string()
      .length(64)
      .optional()
      .describe('Huella SHA-256 opcional de integridad del registro territorial.'),
    lastSynchronizationTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de la última sincronización con la base gubernamental.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de una entidad territorial normalizada.');

export type ITerritorialEntity = z.infer<typeof TerritorialEntitySchema>;
