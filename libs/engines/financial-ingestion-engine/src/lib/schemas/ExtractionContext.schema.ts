/**
 * @file libs/engines/financial-ingestion-engine/src/lib/schemas/ExtractionContext.schema.ts
 * @section Financial Ingestion - Internal Extraction Context
 * @description Define el contrato estructural para el contexto en memoria utilizado
 * durante el escaneo secuencial de libros Excel presupuestarios.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Integridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name ExtractionContextSchema
 * @description Contrato de validación estructural para el estado de la máquina de ingesta.
 */
export const ExtractionContextSchema = z
  .object({
    /** Nombre institucional de la organización asociada al libro presupuestario. */
    organizationNameLiteral: z
      .string()
      .trim()
      .min(2)
      .max(180)
      .optional()
      .describe('Nombre opcional de la organización ejecutora asociada al lote.'),

    /** Nombre del proyecto presupuestario asociado al libro. */
    projectNameLiteral: z
      .string()
      .trim()
      .min(2)
      .max(180)
      .optional()
      .describe('Nombre opcional del proyecto presupuestario asociado al lote.'),

    /** Nombre de la categoría de gasto activa capturada en la fila superior. */
    activeCategorySpecificationLiteral: z
      .string()
      .describe('Literal técnico de la especificación presupuestaria activa.'),

    /** Mapeo de índices de columna física hacia nombres de meses localizados. */
    monthHeadersMapping: z
      .record(z.string().regex(/^\d+$/), z.string())
      .readonly()
      .describe('Diccionario inmutable de correspondencia [Columna]: "Mes Año".'),

    /** Colección de registros capturados antes de la validación final en lote. */
    recordsCollection: z
      .array(z.record(z.string(), z.unknown()))
      .readonly()
      .describe('Colección de registros recolectados durante el escaneo.'),

    /** Identificador de correlación UUID v4 para trazabilidad distribuida. */
    correlationIdentifier: z
      .string()
      .trim()
      .uuid()
      .describe('Identificador de correlación único para trazabilidad SRE.'),
  })
  .readonly()
  .describe('Contrato inmutable del contexto interno de extracción XLSX.');

export type IExtractionContext = z.infer<typeof ExtractionContextSchema>;

/**
 * @interface IMutableExtractionContext
 * @description Contrato interno acotado para la máquina de estados durante el recorrido de filas.
 */
export interface IMutableExtractionContext {
  readonly organizationNameLiteral?: string;
  readonly projectNameLiteral?: string;
  activeCategorySpecificationLiteral: string;
  readonly monthHeadersMapping: Readonly<Record<number, string>>;
  readonly recordsCollection: Record<string, unknown>[];
  readonly correlationIdentifier: string;
}
