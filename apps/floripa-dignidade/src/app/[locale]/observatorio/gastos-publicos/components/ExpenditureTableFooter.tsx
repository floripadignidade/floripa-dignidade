/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ExpenditureTableFooter.tsx
 * @section Observatory UI - Expenditure Table Footer (Atom)
 * @description Pie informativo localizado de la tabla presupuestaria con indicación de
 * origen oficial sin términos informales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

interface IExpenditureTableFooterProperties {
  readonly footerCaptionLiteral: string;
}

/**
 * Pie informativo de atribución oficial en la tabla de gastos públicos.
 */
export const ExpenditureTableFooter = ({
  footerCaptionLiteral,
}: IExpenditureTableFooterProperties) => {
  return (
    <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-600">
      {footerCaptionLiteral}
    </div>
  );
};
