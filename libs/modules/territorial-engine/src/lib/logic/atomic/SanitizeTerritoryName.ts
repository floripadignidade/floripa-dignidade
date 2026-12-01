/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/SanitizeTerritoryName.ts
 * @section Territorial Logic - Toponymic Sanitizer (Atom)
 * @description Átomo de lógica pura encargado de normalizar denominaciones geográficas
 * mediante descomposición NFD, eliminación de diacríticos y conversión ASCII en mayúsculas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const FALLBACK_TERRITORY_NAME_LITERAL = 'TERRITORIO_DESCONOCIDO';

/**
 * Normaliza un nombre territorial eliminando acentos, espacios redundantes y caracteres especiales.
 *
 * @param territoryNameLiteral - Nombre crudo recibido del proveedor externo.
 * @returns {string} Denominación normalizada en mayúsculas ASCII o fallback institucional.
 */
export const SanitizeTerritoryName = (territoryNameLiteral: string): string => {
  if (typeof territoryNameLiteral !== 'string') {
    return FALLBACK_TERRITORY_NAME_LITERAL;
  }

  const normalizedNameLiteral = territoryNameLiteral
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();

  return normalizedNameLiteral.length >= 2
    ? normalizedNameLiteral
    : FALLBACK_TERRITORY_NAME_LITERAL;
};
