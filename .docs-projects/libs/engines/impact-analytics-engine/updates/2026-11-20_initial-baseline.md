# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/impact-analytics-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/impact-analytics-engine`
  (`v1.2.0`, 36 archivos).
- **Capacidades registradas:** Motor bayesiano (`BAYES_ZENITH_V1.3_FLORIPA`), agregación territorial
  por clústeres, enlace gasto-impacto (`LinkPmfExpenditureToSocialImpact`), detector de anomalías
  sociales (`DetectSocialAnomaly`) e i18n trilingüe.
- **Hallazgos críticos:**
  1. Fórmula invertida (`1 - |score - 0.5| * 2`) en `AggregateTerritorialSentiment` frente a
     `CalculateCommunityConsensus` (`|score - 0.5| * 2`).
  2. `src/index.ts` solo exporta `GenerateImpactAnalyticsReport` y 2 schemas, ocultando
     `AggregateBayesianImpactMetrics`, `LinkPmfExpenditureToSocialImpact`, `DetectSocialAnomaly` y
     contratos de entrada.
  3. Desalineamiento de umbrales entre `DetectSpendingAnomaly` (`100k / 0.3`) y
     `DetectSocialAnomaly` (`150k / 0.35`) e incompatibilidad IBGE vs nombre de barrio en
     `IdentifyTerritorialAprovalScore`.
- **Siguiente paso:** Verificar en `libs/modules/reputation-engine`, `interaction-engine` y
  `territorial-engine` qué contratos esperan consumir de este motor.
