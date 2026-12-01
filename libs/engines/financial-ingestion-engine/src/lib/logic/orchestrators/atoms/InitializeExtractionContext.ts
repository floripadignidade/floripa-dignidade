/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/orchestrators/atoms/InitializeExtractionContext.ts
 * @section Financial Ingestion - Context Initialization Atom
 * @description Átomo puro encargado de construir el estado inicial sincronizado
 * para el recorrido secuencial de una matriz presupuestaria XLSX.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IMutableExtractionContext } from '../../../schemas/ExtractionContext.schema';

/**
 * Genera una instancia inicial del contexto interno de extracción.
 *
 * @param monthHeadersMapping - Mapa congelado de coordenadas temporales [Columna]: "Mes Año".
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad forense.
 * @param organizationNameLiteral - Nombre opcional de organización ejecutora.
 * @param projectNameLiteral - Nombre opcional del proyecto presupuestario.
 * @returns {IMutableExtractionContext} Contexto inicializado de proceso.
 */
export const InitializeExtractionContext = (
  monthHeadersMapping: Readonly<Record<number, string>>,
  correlationIdentifier: string,
  organizationNameLiteral?: string,
  projectNameLiteral?: string,
): IMutableExtractionContext => {
  return {
    ...(organizationNameLiteral !== undefined && { organizationNameLiteral }),
    ...(projectNameLiteral !== undefined && { projectNameLiteral }),
    activeCategorySpecificationLiteral: '',
    monthHeadersMapping,
    recordsCollection: [],
    correlationIdentifier,
  };
};
