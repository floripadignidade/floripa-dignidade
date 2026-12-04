/**
 * @file libs/modules/identity/src/lib/logic/atomic/EvaluatePasswordStrength.ts
 * @section User Management & Identity - Password Strength Evaluator (Atom)
 * @description Función pura de evaluación de fortaleza de contraseñas alineada con
 * `IDENTITY_SECURITY_STANDARDS` (mínimo 12 caracteres, mayúsculas, minúsculas, números
 * y símbolos especiales), retornando puntaje ordinal 0..4 y porcentaje para medidores accesibles.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security by Design).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export type TPasswordStrengthTierLiteral = 'VERY_WEAK' | 'WEAK' | 'FAIR' | 'STRONG' | 'VERY_STRONG';

export interface IPasswordStrengthEvaluationResult {
  readonly strengthScoreQuantity: number;
  readonly strengthPercentageNumeric: number;
  readonly tierLiteral: TPasswordStrengthTierLiteral;
  readonly hasMinimumLengthBoolean: boolean;
  readonly hasUppercaseLetterBoolean: boolean;
  readonly hasLowercaseLetterBoolean: boolean;
  readonly hasNumericDigitBoolean: boolean;
  readonly hasSpecialSymbolBoolean: boolean;
  readonly meetsSecurityStandardsBoolean: boolean;
}

const MINIMUM_RECOMMENDED_LENGTH_QUANTITY = 12;
const MINIMUM_BASIC_LENGTH_QUANTITY = 8;

const SPECIAL_CHARACTERS_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;
const UPPERCASE_LETTER_REGEX = /[A-Z]/;
const LOWERCASE_LETTER_REGEX = /[a-z]/;
const NUMERIC_DIGIT_REGEX = /[0-9]/;

const TIER_BY_SCORE_COLLECTION: readonly TPasswordStrengthTierLiteral[] = Object.freeze([
  'VERY_WEAK',
  'WEAK',
  'FAIR',
  'STRONG',
  'VERY_STRONG',
]);

const resolveStrengthTierLiteralAction = (scoreQuantity: number): TPasswordStrengthTierLiteral => {
  const clampedIndexNumeric = Math.min(4, Math.max(0, Math.trunc(scoreQuantity)));
  return TIER_BY_SCORE_COLLECTION[clampedIndexNumeric] ?? 'VERY_WEAK';
};

const calculatePasswordScoreQuantityAction = (
  passwordLengthQuantity: number,
  hasMinimumLengthBoolean: boolean,
  hasUppercaseLetterBoolean: boolean,
  hasLowercaseLetterBoolean: boolean,
  hasNumericDigitBoolean: boolean,
  hasSpecialSymbolBoolean: boolean,
): number => {
  const criteriaSatisfactionCollection: readonly boolean[] = [
    passwordLengthQuantity >= MINIMUM_BASIC_LENGTH_QUANTITY,
    hasMinimumLengthBoolean,
    hasUppercaseLetterBoolean && hasLowercaseLetterBoolean,
    hasNumericDigitBoolean && hasSpecialSymbolBoolean,
  ];
  return criteriaSatisfactionCollection.filter(Boolean).length;
};

/**
 * Evalúa de forma pura los requisitos de entropía y fortaleza de una contraseña candidata.
 *
 * @param candidatePasswordLiteral - Cadena de contraseña a evaluar.
 * @returns {IPasswordStrengthEvaluationResult} Diagnóstico detallado inmutable.
 */
export const EvaluatePasswordStrength = (
  candidatePasswordLiteral: string | null | undefined,
): IPasswordStrengthEvaluationResult => {
  const sanitizedPasswordLiteral = candidatePasswordLiteral ?? '';

  const hasMinimumLengthBoolean =
    sanitizedPasswordLiteral.length >= MINIMUM_RECOMMENDED_LENGTH_QUANTITY;
  const hasUppercaseLetterBoolean = UPPERCASE_LETTER_REGEX.test(sanitizedPasswordLiteral);
  const hasLowercaseLetterBoolean = LOWERCASE_LETTER_REGEX.test(sanitizedPasswordLiteral);
  const hasNumericDigitBoolean = NUMERIC_DIGIT_REGEX.test(sanitizedPasswordLiteral);
  const hasSpecialSymbolBoolean = SPECIAL_CHARACTERS_REGEX.test(sanitizedPasswordLiteral);

  const normalizedScoreQuantity = calculatePasswordScoreQuantityAction(
    sanitizedPasswordLiteral.length,
    hasMinimumLengthBoolean,
    hasUppercaseLetterBoolean,
    hasLowercaseLetterBoolean,
    hasNumericDigitBoolean,
    hasSpecialSymbolBoolean,
  );
  const strengthPercentageNumeric = Math.round((normalizedScoreQuantity / 4) * 100);
  const isCompliantWithSecurityStandardsBoolean = [
    hasMinimumLengthBoolean,
    hasUppercaseLetterBoolean,
    hasLowercaseLetterBoolean,
    hasNumericDigitBoolean,
    hasSpecialSymbolBoolean,
  ].every(Boolean);

  return Object.freeze({
    strengthScoreQuantity: normalizedScoreQuantity,
    strengthPercentageNumeric,
    tierLiteral: resolveStrengthTierLiteralAction(normalizedScoreQuantity),
    hasMinimumLengthBoolean,
    hasUppercaseLetterBoolean,
    hasLowercaseLetterBoolean,
    hasNumericDigitBoolean,
    hasSpecialSymbolBoolean,
    meetsSecurityStandardsBoolean: isCompliantWithSecurityStandardsBoolean,
  });
};
