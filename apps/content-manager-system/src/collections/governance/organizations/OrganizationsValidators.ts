/**
 * @file apps/content-manager-system/src/collections/governance/organizations/OrganizationsValidators.ts
 * @section CMS Governance - Organizations Field Validators (Atom)
 * @description Validadores puros para slug multi-tenant, colores hexadecimales (ADR 0029)
 * e inscripción CNPJ mediante algoritmo Módulo 11 (`EnterpriseCnpjSchema`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y Receita Federal (Módulo 11).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { EnterpriseCnpjSchema } from '@floripa-dignidade/contracts';

const SLUG_FORMAT_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEXADECIMAL_COLOR_REGEX = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;

/**
 * Valida que el identificador legal ingresado cumpla el algoritmo Módulo 11 de CNPJ.
 * Acepta formato numérico puro (14 dígitos) o con máscara estándar (`XX.XXX.XXX/XXXX-XX`).
 *
 * @param candidateValue - Valor ingresado en `legalIdentificationLiteral`.
 * @returns {string | true} Verdadero si es válido o mensaje de corrección.
 */
export const validateEnterpriseCnpjFormat = (candidateValue: unknown): string | true => {
  if (typeof candidateValue !== 'string' || candidateValue.trim().length === 0) {
    return 'A identificação legal (CNPJ) é obrigatória.';
  }

  const normalizedCnpjDigitsLiteral = candidateValue.trim().replace(/[.\-/]/g, '');
  const validationResult = EnterpriseCnpjSchema.safeParse(normalizedCnpjDigitsLiteral);

  return (
    validationResult.success ||
    'O CNPJ informado é inválido conforme os dígitos verificadores (Módulo 11).'
  );
};

/**
 * Valida que el slug institucional sea seguro para enrutamiento URL Multi-tenant.
 *
 * @param candidateValue - Valor ingresado en el campo de slug.
 * @returns {string | true} Verdadero si cumple el estándar o mensaje de validación.
 */
export const validateSlugFormat = (candidateValue: unknown): string | true => {
  const isValidSlugBoolean =
    typeof candidateValue === 'string' && SLUG_FORMAT_REGEX.test(candidateValue.trim());
  return isValidSlugBoolean || 'O slug deve conter apenas letras minúsculas, números e hífens.';
};

/**
 * Valida que el color de marca respete la notación hexadecimal estándar (ADR 0029).
 *
 * @param candidateValue - Valor hexadecimal ingresado en el campo visual.
 * @returns {string | true} Verdadero si es válido/vacío o mensaje de error.
 */
export const validateHexadecimalColorFormat = (candidateValue: unknown): string | true => {
  if (candidateValue === undefined || candidateValue === null || candidateValue === '') {
    return true;
  }

  const isValidHexBoolean =
    typeof candidateValue === 'string' && HEXADECIMAL_COLOR_REGEX.test(candidateValue.trim());
  return isValidHexBoolean || 'A cor deve seguir o formato hexadecimal válido (ex: #003366).';
};
