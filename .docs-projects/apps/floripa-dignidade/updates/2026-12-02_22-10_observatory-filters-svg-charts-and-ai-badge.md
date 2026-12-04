# Actualización Incremental: Observatorio Interactivo, SVG y Riesgo Cognitivo (`apps/floripa-dignidade`)

**Fecha:** `2026-12-02 22:10` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade/{package.json,next.config.js,src/app/[locale]/observatorio/**}`

---

## Resumen de Cambios Aplicados

1. **Indicador Cognitivo en Vivo (`EvaluateObservatoryCognitiveRisk.ts` +
   `ObservatoryCognitiveRiskBadge.tsx`):**
   - Integrado `@floripa-dignidade/health-analysis-engine` (`BrainOrchestrator`) sobre métricas
     agregadas libres de PII con contingencia determinista.
2. **Filtros Multi-Criterio y Visualizaciones SVG (`ObservatoryInteractiveDashboard.tsx`,
   `ObservatoryFiltersBar.tsx`, `ObservatoryChartsSection.tsx`, `BuildObservatoryChartSeries.ts`):**
   - Selectores de secretaría/función y rango temporal + buscador con debounce (`200 ms`), gráficos
     vectoriales `AccessibleBarChart` / `BudgetTrendLine`, paridad i18n trilingüe actualizada en
     `ObservatoryI18n.schema.ts` + `observatory.json` y preservación estricta de no serialización de
     filas para visitantes anónimos.
