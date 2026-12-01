# UPDATE 2026-11-29 22:05 — Ola 4.3 (`libs/engines/impact-analytics-engine`): Cierre Integral

- **Contexto:** Cierre completo (Bloques `1/2` y `2/2`) de
  `@floripa-dignidade/impact-analytics-engine` bajo `OEDP-V18.1`.
- **Cambios consolidados:**
  - `BayesianAlgorithm.config.ts`, `DetectSocialAnomaly.ts`, `DetectSpendingAnomaly.ts`: unificados
    umbrales de anomalía (`150_000` / `0.35`) en `ANOMALY_THRESHOLDS` y purgado `BAYES_ZENITH_*`.
  - `AggregateTerritorialSentiment.ts`: corregida fórmula invertida de consenso usando
    `CalculateCommunityConsensus`, propagado `identityTrustWeightScoreNumeric` y reducido a `<= 150`
    líneas.
  - `AccumulatePulseMetrics.ts`, `MapEvaluationAuthorityWeight.ts`, `EvaluationInput.schema.ts`:
    soporte opcional para `identityTrustWeightScoreNumeric` en `[0.1, 1.0]` con compatibilidad
    total.
  - `IdentifyTerritorialAprovalScore.ts`: exportado `IdentifyTerritorialApprovalScore` (con alias
    `@deprecated`) y búsqueda normalizada `.trim().toUpperCase()`.
  - `AssemblePopularAcceptanceIndicator.ts`, `AggregateBayesianImpactMetrics.ts`,
    `GenerateImpactAnalyticsReport.ts`, `LinkPmfExpenditureToSocialImpact.ts`,
    `ValidateTerritorialReportADN.ts`: propagación de `correlationIdentifier`, eliminación de doble
    `ReportForensicException`, reducción SRP `<= 150` líneas y purga léxica.
  - `src/index.ts`, `project.json`, `tsconfig*.json`, `README.md`,
    `CONTEXT-impact-analytics-engine.md`: exportaciones nominales completas, _Source-First_ puro
    (`--noEmit`) y documentación `OEDP-V18.1`.
- **Siguiente paso:** Iniciar **Ola 4.4 (`@floripa-dignidade/health-analysis-engine`)**.
