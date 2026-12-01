/**
 * @file libs/shared/utility/src/logic/masking/ApplyElectronicMailMask.ts
 * @section Shared Utility - Electronic Mail Privacy Mask
 * @description Átomo puro encargado de ofuscar la parte local de direcciones de
 * correo electrónico preservando el dominio bajo cumplimiento LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Oculta el núcleo local de una dirección de correo electrónico preservando su dominio.
 *
 * @param rawEmailLiteral - Dirección de correo electrónico cruda.
 * @returns {string} Dirección enmascarada o `'***@***.***'` ante formato inválido.
 */
export const ApplyElectronicMailMask = (rawEmailLiteral: string): string => {
  const trimmedEmailLiteral = typeof rawEmailLiteral === 'string' ? rawEmailLiteral.trim() : '';
  const emailPartsCollection = trimmedEmailLiteral.split('@');

  if (emailPartsCollection.length !== 2) {
    return '***@***.***';
  }

  const localPartLiteral = emailPartsCollection[0] || '';
  const domainPartLiteral = emailPartsCollection[1] || '';

  if (localPartLiteral.length <= 2) {
    return `***@${domainPartLiteral}`;
  }

  const firstCharacterLiteral = localPartLiteral.charAt(0);
  const lastCharacterLiteral = localPartLiteral.charAt(localPartLiteral.length - 1);

  return `${firstCharacterLiteral}***${lastCharacterLiteral}@${domainPartLiteral}`;
};
