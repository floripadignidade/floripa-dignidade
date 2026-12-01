/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ExpenditureTable.tsx
 * @section Observatory UI - Expenditure Table Container (Organism)
 * @description Tabla responsiva y accesible con textos y cabeceras localizados
 * íntegramente mediante `ObservatoryI18nSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TSupportedLocale } from '@floripa-dignidade/contracts';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';
import { ExpenditureTableFooter } from './ExpenditureTableFooter';
import { ExpenditureTableHeader } from './ExpenditureTableHeader';
import { ExpenditureTableRow, type IExpenditureRowPresentationItem } from './ExpenditureTableRow';

interface IExpenditureTableProperties {
  readonly rowsCollection: readonly IExpenditureRowPresentationItem[];
  readonly localeIdentifier: TSupportedLocale;
  readonly tableLabels: IObservatoryI18n['table'];
}

/**
 * Tabla principal de partidas presupuestarias públicas auditadas.
 */
export const ExpenditureTable = ({
  rowsCollection,
  localeIdentifier,
  tableLabels,
}: IExpenditureTableProperties) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-left text-sm"
          aria-label={tableLabels.tableAriaLabelLiteral}
        >
          <ExpenditureTableHeader tableLabels={tableLabels} />

          <tbody className="divide-y divide-slate-200">
            {rowsCollection.map((rowItemSnapshot) => (
              <ExpenditureTableRow
                key={rowItemSnapshot.expenditureRecord.expenditureIdentifier}
                rowItemSnapshot={rowItemSnapshot}
                localeIdentifier={localeIdentifier}
                tableLabels={tableLabels}
              />
            ))}
          </tbody>
        </table>
      </div>

      <ExpenditureTableFooter footerCaptionLiteral={tableLabels.footerCaptionLiteral} />
    </div>
  );
};
