/**
 * @file libs/shared/utility/src/logic/masking/ApplyBrazilianDocumentMask.ts
 * @section Shared Utility - Brazilian Fiscal Document Mask
 * @description Átomo puro encargado de enmascarar documentos fiscales brasileños
 * (CPF de 11 dígitos o CNPJ de 14 dígitos) conforme a minimización de datos LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Transforma un CPF (11 dígitos) o CNPJ (14 dígitos) en su representación enmascarada.
 *
 * @param rawDocumentLiteral - Cadena documental cruda de entrada.
 * @returns {string} Documento enmascarado o literal genérico `'DOCUMENTO_PROTEGIDO'`.
 */
export const ApplyBrazilianDocumentMask = (rawDocumentLiteral: string): string => {
  const numbersOnlyLiteral =
    typeof rawDocumentLiteral === 'string' ? rawDocumentLiteral.replace(/\D/g, '') : '';

  if (numbersOnlyLiteral.length === 11) {
    return `***.${numbersOnlyLiteral.substring(3, 6)}.${numbersOnlyLiteral.substring(6, 9)}-**`;
  }

  if (numbersOnlyLiteral.length === 14) {
    return `**.${numbersOnlyLiteral.substring(2, 5)}.${numbersOnlyLiteral.substring(5, 8)}/${numbersOnlyLiteral.substring(8, 12)}-**`;
  }

  return 'DOCUMENTO_PROTEGIDO';
};
