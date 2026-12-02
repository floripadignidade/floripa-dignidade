/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ExpenditureTableRow.tsx
 * @section Observatory UI - Expenditure Row Presentation (Atom)
 * @description Fila de tabla que recibe el documento fiscal ya enmascarado bajo LGPD en
 * servidor, formatea fecha según el código BCP 47 activo y localiza las etiquetas accesibles
 * consumiendo las propiedades canónicas de `IPublicExpenditure`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPublicExpenditure, TSupportedLocale } from '@floripa-dignidade/contracts';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';
import { AiAuditBadge } from './AiAuditBadge';

export interface IExpenditureRowPresentationItem {
  readonly expenditureRecord: IPublicExpenditure;
  readonly maskedDocumentLiteral: string;
}

interface IExpenditureTableRowProperties {
  readonly rowItemSnapshot: IExpenditureRowPresentationItem;
  readonly localeIdentifier: TSupportedLocale;
  readonly tableLabels: IObservatoryI18n['table'];
}

/**
 * Renderiza una fila presupuestaria con formato monetario BRL, fecha localizada y masking LGPD.
 */
export const ExpenditureTableRow = ({
  rowItemSnapshot,
  localeIdentifier,
  tableLabels,
}: IExpenditureTableRowProperties) => {
  const { expenditureRecord, maskedDocumentLiteral } = rowItemSnapshot;

  const formattedCurrencyLiteral = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(expenditureRecord.totalExecutedAmountNumeric);

  const parsedOccurrenceDate = new Date(expenditureRecord.auditMetadata.extractionTimestampISO);
  const formattedOccurrenceDateLiteral = !Number.isNaN(parsedOccurrenceDate.getTime())
    ? new Intl.DateTimeFormat(localeIdentifier, {
        dateStyle: 'short',
        timeZone: 'America/Sao_Paulo',
      }).format(parsedOccurrenceDate)
    : tableLabels.unavailableDateLiteral;

  return (
    <tr className="transition-colors hover:bg-slate-50/80">
      <td className="px-6 py-4">
        <div className="font-bold text-navy-900">
          {expenditureRecord.providerMetadata.legalNameLiteral}
        </div>
        <div className="mt-0.5 text-xs text-slate-600">{formattedOccurrenceDateLiteral}</div>
      </td>

      <td className="px-6 py-4">
        <code
          className="rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-800"
          aria-label={tableLabels.maskedDocumentAriaLabelLiteral}
        >
          {maskedDocumentLiteral}
        </code>
      </td>

      <td className="px-6 py-4 text-slate-700">
        {expenditureRecord.functionalCategory.functionNameLiteral}
      </td>

      <td className="px-6 py-4 text-right font-mono font-bold text-navy-900">
        {formattedCurrencyLiteral}
      </td>

      <td className="px-6 py-4 text-center">
        <AiAuditBadge
          anomalyScoreNumeric={expenditureRecord.auditMetadata.lastAnomalyScoreNumeric}
          nominalLabelLiteral={tableLabels.badgeNominalLiteral}
          auditRequiredLabelLiteral={tableLabels.badgeAuditRequiredLiteral}
        />
      </td>
    </tr>
  );
};
