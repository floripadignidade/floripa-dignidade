# `@floripa-dignidade/impact-analytics-engine`

**Versión:** `1.2.0` · **Protocolo:** `OEDP-V18.1` (_Source-First_ & _Clean Paths_)  
**Etiquetas Nx:** `scope:engines` · `type:logic` · `platform:isomorphic`  
**Normas Aplicadas:** ISO/IEC 11179 · ISO/IEC 25010 · ISO 20488 · ADR 0030

---

## 1. Propósito Arquitectónico

Motor algorítmico agnóstico de inteligencia estadística del ecosistema **Floripa Dignidade**.
Transforma colecciones normalizadas de evaluaciones ciudadanas (`IEvaluationInput`) y partidas
presupuestarias (`IExpenditureInput`) en indicadores bayesianos ponderados, mapas de calor por
territorio, índices de eficiencia social y dictámenes multidimensionales de anomalía.

---

## 2. Arquitectura y Flujo Matemático

```mermaid
flowchart LR
  In["IEvaluationInput[] / IExpenditureInput"] --> Report["GenerateImpactAnalyticsReport"]
  Report --> Bayes["AggregateBayesianImpactMetrics (C=10, m=0.5)"]
  Report --> Geo["AggregateTerritorialSentiment (CalculateCommunityConsensus)"]
  Bayes --> Global["IPopularAcceptanceIndicator"]
  Geo --> Clusters["ITerritorialImpactReport"]
  In --> Link["LinkPmfExpenditureToSocialImpact"]
  Clusters --> Link
  Link --> Eff["ISocialEfficiencyReport"]
  In --> Anomaly["DetectSocialAnomaly (150k / 0.35)"]
  Anomaly --> Verdict["ISocialAnomalyVerdict"]
```

---

## 3. Superficie Pública (`src/index.ts`)

- **Orquestadores y Detectores:** `GenerateImpactAnalyticsReport`, `AggregateBayesianImpactMetrics`,
  `LinkPmfExpenditureToSocialImpact`, `DetectSocialAnomaly`.
- **Contratos y Config:** `BAYESIAN_ALGORITHM_CONFIGURATION`, `EvaluationInputSchema`,
  `ExpenditureInputSchema`, `PopularAcceptanceIndicatorSchema`, `TerritorialImpactReportSchema`,
  `SocialEfficiencyReportSchema`, `SocialAnomalyVerdictSchema`, `ImpactAnalyticsI18nSchema`.

---

## 4. Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/impact-analytics-engine
pnpm exec nx lint @floripa-dignidade/impact-analytics-engine
pnpm exec nx build @floripa-dignidade/impact-analytics-engine
pnpm weaver:build
```
