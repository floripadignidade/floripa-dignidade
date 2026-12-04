'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/AccessibleBarChart.tsx
 * @section Shared UI Foundry - Accessible Vector Bar Chart (Molecule)
 * @description Gráfico vectorial SVG puro de barras horizontales sin dependencias pesadas.
 * Cumple WCAG 2.2 AAA (`role="img"`, `<title>`, `<desc>`, contraste `>= 7:1` y tabla
 * oculta semántica de respaldo para lectores de pantalla).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useId, useMemo } from 'react';

export interface IAccessibleBarChartItem {
  readonly labelLiteral: string;
  readonly valueNumeric: number;
  readonly formattedValueLiteral: string;
}

export interface IAccessibleBarChartProperties {
  readonly titleLiteral: string;
  readonly descriptionLiteral: string;
  readonly categoryColumnLabelLiteral: string;
  readonly valueColumnLabelLiteral: string;
  readonly emptyNoticeLiteral: string;
  readonly itemsCollection: readonly IAccessibleBarChartItem[];
}

const SVG_VIEWBOX_WIDTH_QUANTITY = 640;
const ROW_HEIGHT_QUANTITY = 48;
const TOP_PADDING_QUANTITY = 16;
const BAR_MAX_WIDTH_QUANTITY = 350;
const LABEL_X_OFFSET_QUANTITY = 8;
const BAR_X_OFFSET_QUANTITY = 200;

/**
 * Renderiza un gráfico SVG de barras horizontales con tabla oculta accesible.
 */
export const AccessibleBarChart: React.FC<IAccessibleBarChartProperties> = ({
  titleLiteral,
  descriptionLiteral,
  categoryColumnLabelLiteral,
  valueColumnLabelLiteral,
  emptyNoticeLiteral,
  itemsCollection,
}) => {
  const reactInstanceIdentifier = useId();
  const titleElementIdentifier = `bar-chart-title-${reactInstanceIdentifier}`;
  const descriptionElementIdentifier = `bar-chart-desc-${reactInstanceIdentifier}`;

  const { maxValueNumeric, totalSvgHeightQuantity } = useMemo(() => {
    const computedMaxNumeric = itemsCollection.reduce(
      (currentMaxNumeric, currentItem) => Math.max(currentMaxNumeric, currentItem.valueNumeric),
      0,
    );
    return {
      maxValueNumeric: computedMaxNumeric > 0 ? computedMaxNumeric : 1,
      totalSvgHeightQuantity: Math.max(
        120,
        TOP_PADDING_QUANTITY + itemsCollection.length * ROW_HEIGHT_QUANTITY + 12,
      ),
    };
  }, [itemsCollection]);

  if (itemsCollection.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-display text-lg font-black text-slate-900">{titleLiteral}</h3>
        <p className="mt-2 text-sm text-slate-600">{emptyNoticeLiteral}</p>
      </section>
    );
  }

  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <figcaption className="mb-4 space-y-1">
        <h3 className="font-display text-lg font-black text-slate-900">{titleLiteral}</h3>
        <p className="text-xs font-medium text-slate-700">{descriptionLiteral}</p>
      </figcaption>

      <svg
        role="img"
        aria-labelledby={`${titleElementIdentifier} ${descriptionElementIdentifier}`}
        viewBox={`0 0 ${SVG_VIEWBOX_WIDTH_QUANTITY} ${totalSvgHeightQuantity}`}
        className="h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <title id={titleElementIdentifier}>{titleLiteral}</title>
        <desc id={descriptionElementIdentifier}>{descriptionLiteral}</desc>

        {itemsCollection.map((barItem, indexNumeric) => {
          const rowTopYNumeric = TOP_PADDING_QUANTITY + indexNumeric * ROW_HEIGHT_QUANTITY;
          const computedBarWidthNumeric = Math.max(
            6,
            Math.round((barItem.valueNumeric / maxValueNumeric) * BAR_MAX_WIDTH_QUANTITY),
          );
          const barFillColorLiteral = indexNumeric % 2 === 0 ? '#003366' : '#005C99';
          const truncatedLabelLiteral =
            barItem.labelLiteral.length > 24
              ? `${barItem.labelLiteral.slice(0, 23)}…`
              : barItem.labelLiteral;

          return (
            <g key={barItem.labelLiteral}>
              <text
                x={LABEL_X_OFFSET_QUANTITY}
                y={rowTopYNumeric + 20}
                fill="#0F172A"
                fontSize="12"
                fontWeight="700"
              >
                {truncatedLabelLiteral}
              </text>

              <rect
                x={BAR_X_OFFSET_QUANTITY}
                y={rowTopYNumeric + 6}
                width={BAR_MAX_WIDTH_QUANTITY}
                height={20}
                rx={6}
                fill="#E2E8F0"
              />

              <rect
                x={BAR_X_OFFSET_QUANTITY}
                y={rowTopYNumeric + 6}
                width={computedBarWidthNumeric}
                height={20}
                rx={6}
                fill={barFillColorLiteral}
              />

              <text
                x={BAR_X_OFFSET_QUANTITY + BAR_MAX_WIDTH_QUANTITY + 12}
                y={rowTopYNumeric + 20}
                fill="#0F172A"
                fontSize="12"
                fontWeight="700"
              >
                {barItem.formattedValueLiteral}
              </text>
            </g>
          );
        })}
      </svg>

      <table className="sr-only">
        <caption>{titleLiteral}</caption>
        <thead>
          <tr>
            <th scope="col">{categoryColumnLabelLiteral}</th>
            <th scope="col">{valueColumnLabelLiteral}</th>
          </tr>
        </thead>
        <tbody>
          {itemsCollection.map((barItem) => (
            <tr key={barItem.labelLiteral}>
              <td>{barItem.labelLiteral}</td>
              <td>{barItem.formattedValueLiteral}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};
