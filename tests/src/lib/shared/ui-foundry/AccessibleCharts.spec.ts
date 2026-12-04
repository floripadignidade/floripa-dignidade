/**
 * @file tests/src/lib/shared/ui-foundry/AccessibleCharts.spec.ts
 * @section Quality Assurance - Accessible Vector Charts Mirror Specification
 * @description Valida accesibilidad SVG (`role="img"`, `<title>`, `<desc>`, `aria-labelledby`),
 * tabla oculta semántica de respaldo (`sr-only`) y estado vacío de `AccessibleBarChart` y
 * `BudgetTrendLine`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { render, screen } from '@testing-library/react';
import React from 'react';

import { AccessibleBarChart, BudgetTrendLine } from '@floripa-dignidade/shared-ui-foundry';

describe('AccessibleBarChart & BudgetTrendLine', () => {
  it('debe renderizar AccessibleBarChart con SVG accesible, título, descripción y tabla sr-only', () => {
    render(
      React.createElement(AccessibleBarChart, {
        titleLiteral: 'Gastos por Secretaria',
        descriptionLiteral: 'Distribuição consolidada do exercício fiscal.',
        categoryColumnLabelLiteral: 'Secretaria',
        valueColumnLabelLiteral: 'Valor Executado',
        emptyNoticeLiteral: 'Sem dados disponíveis.',
        itemsCollection: [
          {
            labelLiteral: 'Saúde Pública',
            valueNumeric: 250_000,
            formattedValueLiteral: 'R$ 250.000,00',
          },
          {
            labelLiteral: 'Assistência Social',
            valueNumeric: 180_000,
            formattedValueLiteral: 'R$ 180.000,00',
          },
        ],
      }),
    );

    const chartSvg = screen.getByRole('img', { name: /Gastos por Secretaria/i });
    expect(chartSvg).toHaveAttribute('aria-labelledby');

    const matchingDescriptionsCollection = screen.getAllByText(
      'Distribuição consolidada do exercício fiscal.',
    );
    expect(matchingDescriptionsCollection.length).toBeGreaterThanOrEqual(1);

    const backupTable = screen.getByRole('table');
    expect(backupTable).toHaveClass('sr-only');
    expect(screen.getByRole('columnheader', { name: 'Secretaria' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Valor Executado' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Saúde Pública' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'R$ 180.000,00' })).toBeInTheDocument();
  });

  it('debe renderizar BudgetTrendLine con polilínea SVG, tabla sr-only y aviso vacío', () => {
    const { rerender } = render(
      React.createElement(BudgetTrendLine, {
        titleLiteral: 'Evolução Mensal',
        descriptionLiteral: 'Série temporal de execução orçamentária.',
        periodColumnLabelLiteral: 'Período',
        valueColumnLabelLiteral: 'Montante',
        emptyNoticeLiteral: 'Nenhum período registrado.',
        pointsCollection: [
          {
            periodLabelLiteral: '01/2026',
            valueNumeric: 120_000,
            formattedValueLiteral: 'R$ 120.000,00',
          },
          {
            periodLabelLiteral: '02/2026',
            valueNumeric: 195_000,
            formattedValueLiteral: 'R$ 195.000,00',
          },
        ],
      }),
    );

    const trendSvg = screen.getByRole('img', { name: /Evolução Mensal/i });
    expect(trendSvg).toHaveAttribute('aria-labelledby');
    expect(screen.getByRole('table')).toHaveClass('sr-only');
    expect(screen.getByRole('columnheader', { name: 'Período' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '02/2026' })).toBeInTheDocument();

    rerender(
      React.createElement(BudgetTrendLine, {
        titleLiteral: 'Evolução Mensal',
        descriptionLiteral: 'Série temporal de execução orçamentária.',
        periodColumnLabelLiteral: 'Período',
        valueColumnLabelLiteral: 'Montante',
        emptyNoticeLiteral: 'Nenhum período registrado.',
        pointsCollection: [],
      }),
    );

    expect(screen.getByText('Nenhum período registrado.')).toBeInTheDocument();
  });
});
