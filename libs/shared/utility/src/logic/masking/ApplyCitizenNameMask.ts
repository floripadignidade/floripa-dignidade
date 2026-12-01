/**
 * @file libs/shared/utility/src/logic/masking/ApplyCitizenNameMask.ts
 * @section Shared Utility - Citizen Name Privacy Mask
 * @description Átomo puro encargado de anonimizar nombres civiles manteniendo el primer
 * nombre y la inicial del último apellido bajo cumplimiento LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Transforma un nombre civil en una firma pública enmascarada (`NOMBRE I.`).
 *
 * @param rawNameLiteral - Nombre completo de entrada.
 * @returns {string} Identidad pública anonimizada con respaldo `'CIDADÃO'`.
 */
export const ApplyCitizenNameMask = (rawNameLiteral: string): string => {
  const trimmedNameLiteral = typeof rawNameLiteral === 'string' ? rawNameLiteral.trim() : '';
  if (trimmedNameLiteral.length === 0) {
    return 'CIDADÃO';
  }

  const nameSegmentsCollection = trimmedNameLiteral.split(/\s+/);
  const firstNameLiteral = nameSegmentsCollection[0] ?? 'CIDADÃO';

  if (nameSegmentsCollection.length === 1) {
    return firstNameLiteral;
  }

  const lastNamePartLiteral = nameSegmentsCollection[nameSegmentsCollection.length - 1] ?? '';
  const lastNameInitialLiteral = lastNamePartLiteral.charAt(0);

  return lastNameInitialLiteral.length > 0
    ? `${firstNameLiteral} ${lastNameInitialLiteral}.`
    : firstNameLiteral;
};
