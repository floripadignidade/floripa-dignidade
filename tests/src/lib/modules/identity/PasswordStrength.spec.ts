/**
 * @file tests/src/lib/modules/identity/PasswordStrength.spec.ts
 * @section Quality Assurance - Password Strength Evaluator Mirror Specification
 * @description Valida exhaustivamente `EvaluatePasswordStrength` con los 5 criterios
 * de entropía (`>= 12` caracteres, mayúsculas, minúsculas, dígitos numéricos y símbolos)
 * y la progresión de niveles (`VERY_WEAK` a `VERY_STRONG`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { EvaluatePasswordStrength } from '@floripa-dignidade/identity';

describe('EvaluatePasswordStrength', () => {
  it('debe clasificar entradas vacías, nulas o cortas sin criterios como VERY_WEAK', () => {
    const emptyResult = EvaluatePasswordStrength('');
    const nullResult = EvaluatePasswordStrength(null);
    const shortLowerResult = EvaluatePasswordStrength('abcdef');

    expect(emptyResult.strengthScoreQuantity).toBe(0);
    expect(emptyResult.strengthPercentageNumeric).toBe(0);
    expect(emptyResult.tierLiteral).toBe('VERY_WEAK');
    expect(emptyResult.meetsSecurityStandardsBoolean).toBe(false);
    expect(nullResult.tierLiteral).toBe('VERY_WEAK');
    expect(shortLowerResult.strengthScoreQuantity).toBe(0);
    expect(Object.isFrozen(emptyResult)).toBe(true);
  });

  it('debe clasificar niveles intermedios WEAK, FAIR y STRONG de forma determinista', () => {
    const weakResult = EvaluatePasswordStrength('abcdefgh');
    expect(weakResult.strengthScoreQuantity).toBe(1);
    expect(weakResult.strengthPercentageNumeric).toBe(25);
    expect(weakResult.tierLiteral).toBe('WEAK');
    expect(weakResult.meetsSecurityStandardsBoolean).toBe(false);

    const fairResult = EvaluatePasswordStrength('Abcdefgh');
    expect(fairResult.strengthScoreQuantity).toBe(2);
    expect(fairResult.strengthPercentageNumeric).toBe(50);
    expect(fairResult.tierLiteral).toBe('FAIR');
    expect(fairResult.meetsSecurityStandardsBoolean).toBe(false);

    const strongButShortResult = EvaluatePasswordStrength('Abcdef1!');
    expect(strongButShortResult.strengthScoreQuantity).toBe(3);
    expect(strongButShortResult.strengthPercentageNumeric).toBe(75);
    expect(strongButShortResult.tierLiteral).toBe('STRONG');
    expect(strongButShortResult.hasMinimumLengthBoolean).toBe(false);
    expect(strongButShortResult.meetsSecurityStandardsBoolean).toBe(false);
  });

  it('debe certificar VERY_STRONG y meetsSecurityStandardsBoolean únicamente al cumplir los 5 criterios', () => {
    const missingSymbolResult = EvaluatePasswordStrength('FloripaDignidade2026');
    expect(missingSymbolResult.hasMinimumLengthBoolean).toBe(true);
    expect(missingSymbolResult.hasUppercaseLetterBoolean).toBe(true);
    expect(missingSymbolResult.hasLowercaseLetterBoolean).toBe(true);
    expect(missingSymbolResult.hasNumericDigitBoolean).toBe(true);
    expect(missingSymbolResult.hasSpecialSymbolBoolean).toBe(false);
    expect(missingSymbolResult.meetsSecurityStandardsBoolean).toBe(false);

    const compliantResult = EvaluatePasswordStrength('FloripaDignidade#2026');
    expect(compliantResult.strengthScoreQuantity).toBe(4);
    expect(compliantResult.strengthPercentageNumeric).toBe(100);
    expect(compliantResult.tierLiteral).toBe('VERY_STRONG');
    expect(compliantResult.hasMinimumLengthBoolean).toBe(true);
    expect(compliantResult.hasUppercaseLetterBoolean).toBe(true);
    expect(compliantResult.hasLowercaseLetterBoolean).toBe(true);
    expect(compliantResult.hasNumericDigitBoolean).toBe(true);
    expect(compliantResult.hasSpecialSymbolBoolean).toBe(true);
    expect(compliantResult.meetsSecurityStandardsBoolean).toBe(true);
  });
});
