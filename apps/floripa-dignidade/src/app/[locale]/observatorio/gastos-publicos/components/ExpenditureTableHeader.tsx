/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ExpenditureTableHeader.tsx
 * @section Observatory UI - Expenditure Table Header (Atom)
 * @description Encabezado accesible (`<th scope="col">`) con columnas localizadas
 * dinámicamente desde `ObservatoryI18nSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';

interface IExpenditureTableHeaderProperties {
  readonly tableLabels: IObservatoryI18n['table'];
}

/**
 * Renderiza el encabezado semántico de la tabla de ejecución presupuestaria.
 */
export const ExpenditureTableHeader = ({ tableLabels }: IExpenditureTableHeaderProperties) => {
  return (
    <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
      <tr>
        <th scope="col" className="px-6 py-4">
          {tableLabels.columnOrganizationLiteral}
        </th>
        <th scope="col" className="px-6 py-4">
          {tableLabels.columnDocumentLiteral}
        </th>
        <th scope="col" className="px-6 py-4">
          {tableLabels.columnCategoryLiteral}
        </th>
        <th scope="col" className="px-6 py-4 text-right">
          {tableLabels.columnValueLiteral}
        </th>
        <th scope="col" className="px-6 py-4 text-center">
          {tableLabels.columnAuditStatusLiteral}
        </th>
      </tr>
    </thead>
  );
};
