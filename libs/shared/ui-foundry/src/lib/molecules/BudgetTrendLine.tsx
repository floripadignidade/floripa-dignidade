'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/BudgetTrendLine.tsx
 * @section Shared UI Foundry - Accessible Vector Trend Line Chart (Molecule)
 * @description Gráfico vectorial SVG puro de línea temporal sin dependencias externas.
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

export interface IBudgetTrendLinePoint {
  readonly periodLabelLiteral: string;
  readonly valueNumeric: number;
  readonly formattedValueLiteral: string;
}

export interface IBudgetTrendLineProperties {
  readonly titleLiteral: string;
  readonly descriptionLiteral: string;
  readonly periodColumnLabelLiteral: string;
  readonly valueColumnLabelLiteral: string;
  readonly emptyNoticeLiteral: string;
  readonly pointsCollection: readonly IBudgetTrendLinePoint[];
}

const SVG_WIDTH_QUANTITY = 640;
const SVG_HEIGHT_QUANTITY = 220;
const PADDING_LEFT_QUANTITY = 48;
const PADDING_RIGHT_QUANTITY = 48;
const PADDING_TOP_QUANTITY = 28;
const PADDING_BOTTOM_QUANTITY = 46;

/**
 * Renderiza una tendencia temporal presupuestaria en SVG puro con respaldo tabular WCAG AAA.
 */
export const BudgetTrendLine: React.FC<IBudgetTrendLineProperties> = ({
  titleLiteral,
  descriptionLiteral,
  periodColumnLabelLiteral,
  valueColumnLabelLiteral,
  emptyNoticeLiteral,
  pointsCollection,
}) => {
  const reactInstanceIdentifier = useId();
  const titleElementIdentifier = `trend-line-title-${reactInstanceIdentifier}`;
  const descriptionElementIdentifier = `trend-line-desc-${reactInstanceIdentifier}`;

  const computedGeometry = useMemo(() => {
    if (pointsCollection.length === 0) {
      return { coordinatesCollection: [], polylinePointsLiteral: '' };
    }

    const maxNumeric = Math.max(...pointsCollection.map((pointItem) => pointItem.valueNumeric), 1);
    const drawableWidthNumeric =
      SVG_WIDTH_QUANTITY - PADDING_LEFT_QUANTITY - PADDING_RIGHT_QUANTITY;
    const drawableHeightNumeric =
      SVG_HEIGHT_QUANTITY - PADDING_TOP_QUANTITY - PADDING_BOTTOM_QUANTITY;

    const coordinatesCollection = pointsCollection.map((pointItem, indexNumeric) => {
      const horizontalPositionNumeric =
        pointsCollection.length === 1
          ? PADDING_LEFT_QUANTITY + drawableWidthNumeric / 2
          : PADDING_LEFT_QUANTITY +
            (indexNumeric / (pointsCollection.length - 1)) * drawableWidthNumeric;

      const verticalPositionNumeric =
        PADDING_TOP_QUANTITY +
        drawableHeightNumeric -
        (pointItem.valueNumeric / maxNumeric) * drawableHeightNumeric;

      return {
        ...pointItem,
        xNumeric: Math.round(horizontalPositionNumeric),
        yNumeric: Math.round(verticalPositionNumeric),
      };
    });

    const polylinePointsLiteral = coordinatesCollection
      .map((coordinateItem) => `${coordinateItem.xNumeric},${coordinateItem.yNumeric}`)
      .join(' ');

    return { coordinatesCollection, polylinePointsLiteral };
  }, [pointsCollection]);

  if (pointsCollection.length === 0) {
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
        viewBox={`0 0 ${SVG_WIDTH_QUANTITY} ${SVG_HEIGHT_QUANTITY}`}
        className="h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <title id={titleElementIdentifier}>{titleLiteral}</title>
        <desc id={descriptionElementIdentifier}>{descriptionLiteral}</desc>

        <line
          x1={PADDING_LEFT_QUANTITY}
          y1={SVG_HEIGHT_QUANTITY - PADDING_BOTTOM_QUANTITY}
          x2={SVG_WIDTH_QUANTITY - PADDING_RIGHT_QUANTITY}
          y2={SVG_HEIGHT_QUANTITY - PADDING_BOTTOM_QUANTITY}
          stroke="#475569"
          strokeWidth="1.5"
        />

        {computedGeometry.coordinatesCollection.length > 1 && (
          <polyline
            fill="none"
            stroke="#003366"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={computedGeometry.polylinePointsLiteral}
          />
        )}

        {computedGeometry.coordinatesCollection.map((pointItem) => (
          <g key={pointItem.periodLabelLiteral}>
            <circle
              cx={pointItem.xNumeric}
              cy={pointItem.yNumeric}
              r={6}
              fill="#002244"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text
              x={pointItem.xNumeric}
              y={pointItem.yNumeric - 12}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="11"
              fontWeight="700"
            >
              {pointItem.formattedValueLiteral}
            </text>
            <text
              x={pointItem.xNumeric}
              y={SVG_HEIGHT_QUANTITY - 16}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="12"
              fontWeight="700"
            >
              {pointItem.periodLabelLiteral}
            </text>
          </g>
        ))}
      </svg>

      <table className="sr-only">
        <caption>{titleLiteral}</caption>
        <thead>
          <tr>
            <th scope="col">{periodColumnLabelLiteral}</th>
            <th scope="col">{valueColumnLabelLiteral}</th>
          </tr>
        </thead>
        <tbody>
          {pointsCollection.map((pointItem) => (
            <tr key={pointItem.periodLabelLiteral}>
              <td>{pointItem.periodLabelLiteral}</td>
              <td>{pointItem.formattedValueLiteral}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};
