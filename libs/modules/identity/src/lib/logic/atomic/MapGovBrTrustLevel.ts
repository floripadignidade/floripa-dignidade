/**
 * @file libs/modules/identity/src/lib/logic/atomic/MapGovBrTrustLevel.ts
 * @section User Management & Identity - gov.br Confiabilidade Mapper (Atom)
 * @description Traduce los sellos oficiales de confiabilidad de Login Único `gov.br`
 * (`Bronze` -> `0.3`, `Prata` -> `0.7`, `Ouro` -> `1.0`) hacia `IdentityTrustLevelEnum`
 * y bandera de verificación legal bajo diseño Fail-Safe.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { IdentityTrustLevelEnum, type TIdentityTrustLevel } from '@floripa-dignidade/contracts';

/** Resultado inmutable del mapeo oficial de confiabilidad `gov.br`. */
export interface IGovBrTrustMappingResult {
  readonly trustLevelLiteral: TIdentityTrustLevel;
  readonly trustWeightScoreNumeric: number;
  readonly isIdentityLegallyVerifiedBoolean: boolean;
}

const BRONZE_TRUST_SNAPSHOT: IGovBrTrustMappingResult = Object.freeze({
  trustLevelLiteral: IdentityTrustLevelEnum.enum.BRONZE,
  trustWeightScoreNumeric: 0.3,
  isIdentityLegallyVerifiedBoolean: false,
});

const SILVER_TRUST_SNAPSHOT: IGovBrTrustMappingResult = Object.freeze({
  trustLevelLiteral: IdentityTrustLevelEnum.enum.SILVER,
  trustWeightScoreNumeric: 0.7,
  isIdentityLegallyVerifiedBoolean: true,
});

const GOLD_TRUST_SNAPSHOT: IGovBrTrustMappingResult = Object.freeze({
  trustLevelLiteral: IdentityTrustLevelEnum.enum.GOLD,
  trustWeightScoreNumeric: 1.0,
  isIdentityLegallyVerifiedBoolean: true,
});

const GOV_BR_CONFIABILIDADE_MAPPING: Readonly<Record<string, IGovBrTrustMappingResult>> =
  Object.freeze({
    BRONZE: BRONZE_TRUST_SNAPSHOT,
    '1': BRONZE_TRUST_SNAPSHOT,
    PRATA: SILVER_TRUST_SNAPSHOT,
    SILVER: SILVER_TRUST_SNAPSHOT,
    '2': SILVER_TRUST_SNAPSHOT,
    OURO: GOLD_TRUST_SNAPSHOT,
    GOLD: GOLD_TRUST_SNAPSHOT,
    '3': GOLD_TRUST_SNAPSHOT,
  });

/**
 * Mapea el nivel de confiabilidad emitido por `gov.br` a su peso de confianza institucional.
 * Ante valores desconocidos retorna el nivel mínimo `BRONZE` (`0.3`, no verificado).
 *
 * @param confiabilidadeCandidateLiteral - Etiqueta o código numérico devuelto por `gov.br`.
 * @returns {IGovBrTrustMappingResult} Nivel `IdentityTrustLevelEnum`, peso numérico y verificación.
 */
export const MapGovBrTrustLevel = (
  confiabilidadeCandidateLiteral: string | null | undefined,
): IGovBrTrustMappingResult => {
  if (!confiabilidadeCandidateLiteral) {
    return BRONZE_TRUST_SNAPSHOT;
  }

  const normalizedKeyLiteral = confiabilidadeCandidateLiteral.trim().toUpperCase();
  return GOV_BR_CONFIABILIDADE_MAPPING[normalizedKeyLiteral] ?? BRONZE_TRUST_SNAPSHOT;
};
