/**
 * @file libs/modules/identity/src/lib/logic/atomic/CalculateIdentitySeniorityBonus.ts
 * @section User Management & Identity - Seniority Bonus Calculator (Atom)
 * @description Átomo de lógica pura que computa el incremento de confianza por antigüedad
 * en días UTC hasta alcanzar el límite anual de madurez (`365` días -> `+0.2`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Precisión y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IdentitySeniorityResultSchema,
  type IIdentitySeniorityResult,
} from '@floripa-dignidade/contracts';

const SENIORITY_MAXIMUM_BONUS_NUMERIC = 0.2;
const FULL_TRUST_CYCLE_DAYS_QUANTITY = 365;
const MILLISECONDS_PER_DAY_QUANTITY = 1000 * 3600 * 24;

/**
 * Calcula el beneficio lineal de autoridad según antigüedad de activación en UTC.
 *
 * @param activationTimestampISO - Marca temporal ISO 8601 de activación de la identidad.
 * @returns {IIdentitySeniorityResult} Días transcurridos y bono sellado entre `0` y `0.2`.
 */
export const CalculateIdentitySeniorityBonus = (
  activationTimestampISO: string,
): IIdentitySeniorityResult => {
  const activationMomentDate = new Date(activationTimestampISO);
  const currentComparisonMomentDate = new Date();

  const timeDifferenceInMillisecondsQuantity =
    currentComparisonMomentDate.getTime() - activationMomentDate.getTime();

  const daysSinceActivationQuantity = Math.max(
    0,
    Math.floor(timeDifferenceInMillisecondsQuantity / MILLISECONDS_PER_DAY_QUANTITY),
  );

  const seniorityProgressMultiplierNumeric = Math.min(
    daysSinceActivationQuantity / FULL_TRUST_CYCLE_DAYS_QUANTITY,
    1,
  );

  const seniorityBonusNumeric =
    seniorityProgressMultiplierNumeric * SENIORITY_MAXIMUM_BONUS_NUMERIC;

  return Object.freeze(
    IdentitySeniorityResultSchema.parse({
      daysSinceActivationQuantity,
      seniorityBonusNumeric,
    }),
  );
};
