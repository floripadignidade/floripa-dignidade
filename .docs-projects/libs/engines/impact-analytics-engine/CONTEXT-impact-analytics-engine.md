# CONTEXT-impact-analytics-engine — Motor de Analítica Estadística e Impacto Social (`libs/engines/impact-analytics-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/impact-analytics-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/engines/impact-analytics-engine/CONTEXT-impact-analytics-engine.md`
- **Paquete:** `@floripa-dignidade/impact-analytics-engine` (`v1.2.0` sincronizada en `package.json`
  y `IMPACT_ANALYTICS_ENGINE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:engines`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/impact-analytics-engine`
    (`tsc -p libs/engines/impact-analytics-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/impact-analytics-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/impact-analytics-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/impact-analytics-engine`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010
  (Exactitud y Confiabilidad), ISO 20488, ADR 0030 (`i18n/` trilingüe).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Transformar colecciones agnósticas de evaluaciones ciudadanas y
  registros financieros en indicadores estadísticos ponderados mediante Teorema de Bayes, clústeres
  territoriales coherentes con `CalculateCommunityConsensus`, ratios de eficiencia social y
  veredictos multidimensionales de anomalía usando umbrales centralizados.
- **Lo que SÍ hace:**
  - Pondera evaluaciones por identidad o peso opcional (`identityTrustWeightScoreNumeric` en
    `[0.1, 1.0]`, `0.1` anónimo vs `1.0` identificado por defecto) y calcula el promedio bayesiano
    (`C = 10`, `m = 0.5`).
  - Exporta y orquesta el reporte multidimensional (`GenerateImpactAnalyticsReport`), la agregación
    bayesiana (`AggregateBayesianImpactMetrics`), el cruce presupuesto $\leftrightarrow$ impacto
    (`LinkPmfExpenditureToSocialImpact`) y el detector de anomalías (`DetectSocialAnomaly`).
  - Calcula el consenso territorial con la misma fórmula oficial de `CalculateCommunityConsensus`
    (`|score - 0.5| * 2`) y normaliza búsquedas territoriales (`.trim().toUpperCase()` en
    `IdentifyTerritorialApprovalScore`).
  - Unifica los umbrales de anomalía (`150_000` / `0.35`) en
    `BAYESIAN_ALGORITHM_CONFIGURATION.ANOMALY_THRESHOLDS` (`DetectSocialAnomaly` y
    `DetectSpendingAnomaly`).
  - Mantiene diccionarios trilingües (`pt-BR`, `es-ES`, `en-US`) certificados por
    `ImpactAnalyticsI18nSchema`.
- **Lo que NO hace:**
  - No consulta ni persiste en Supabase (opera en memoria sobre entradas agnósticas).
  - No implementa atenuación temporal ni tendencia dinámica aún (`currentAcceptanceTrend` fijo en
    `'STABLE_CONSENSUS'`, `technicalAuditorsQuantity` fijo en `0`).
  - No sustituye la evaluación por partida de `CalculateObservatoryMetrics.ts` (que evalúa el
    puntaje individual `lastAnomalyScoreNumeric > 0.7` de `PublicExpenditureSchema`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Coherencia matemática de consenso:** Tanto el indicador global como los clústeres territoriales
   usan `CalculateCommunityConsensus` (`0.5` $\rightarrow$ `0.0` conflicto máximo; `0.0`/`1.0`
   $\rightarrow$ `1.0` unanimidad).
2. **Umbrales SSOT:** `DetectSocialAnomaly` y `DetectSpendingAnomaly` leen los límites desde
   `BAYESIAN_ALGORITHM_CONFIGURATION.ANOMALY_THRESHOLDS` (`150_000` / `0.35`).
3. **Inmutabilidad y reporte único de excepciones:** Todos los contratos Zod usan `.readonly()`
   (incluidos arrays y subobjetos), los retornos y metadatos se sellan con `Object.freeze`, y los
   orquestadores propagan `GlobalBaseException` ya reportada sin duplicar `ReportForensicException`.
4. **Clean Paths & Source-First:** `src/index.ts` exporta nominalmente todos los esquemas, tipos y
   orquestadores; `tsconfig*.json` fija `composite: false`, `noEmit: true`, `declaration: false`,
   `verbatimModuleSyntax: true`, cero `"references"` y cero `outDir` residual; `project.json`
   ejecuta `tsc --noEmit`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`36` archivos)

```text
libs/engines/impact-analytics-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel completo (v1.2.0, exportaciones nominales)
    └── lib/
        ├── constants/BayesianAlgorithm.config.ts               # C=10, m=0.5, BAYES_STANDARD_V1.3_FLORIPA, ANOMALY_THRESHOLDS
        ├── i18n/{ImpactAnalyticsI18n.schema.ts, {pt-BR,es-ES,en-US}.json}
        ├── schemas/{EvaluationInput,ExpenditureInput,PopularAcceptanceIndicator,SocialAnomalyVerdict,SocialEfficiencyReport,TerritorialImpactReport}.schema.ts
        └── logic/
            ├── {GenerateImpactAnalyticsReport, AggregateBayesianImpactMetrics, LinkPmfExpenditureToSocialImpact}.ts
            └── atomic/
                ├── schemas/{AssemblePopularAcceptanceIndicator, GenerateImpactAnalyticsReport}.schema.ts
                └── {AccumulatePulseMetrics, AggregateTerritorialSentiment, AssembleComprehensiveImpactReport, AssemblePopularAcceptanceIndicator, AssembleSocialEfficiencyReport, CalculateCommunityConsensus, CalculateSocialEfficiencyRatio, CalculateStatisticalConfidence, CalculateWeightedBayesianScore, DetectSocialAnomaly, DetectSpendingAnomaly, IdentifyTerritorialAprovalScore, MapEvaluationAuthorityWeight, ValidateTerritorialReportADN}.ts
```

### 4.2. Ficha Funcional por Aparato

- **Contratos y Config (`schemas/`, `constants/`):** Todos sellados con `.readonly()` integral y
  `Object.freeze`; `EvaluationInputSchema` soporta `identityTrustWeightScoreNumeric?`.
- **Orquestadores (`GenerateImpactAnalyticsReport`, `AggregateBayesianImpactMetrics`,
  `LinkPmfExpenditureToSocialImpact`):** Todos `<= 150` líneas, `ResolveCorrelationIdentifier`,
  `TraceExecutionTime`, telemetría en prosa técnica y propagación limpia de `GlobalBaseException`.
- **Átomos (`logic/atomic/`):** `AggregateTerritorialSentiment` corregido con
  `CalculateCommunityConsensus`; `AssemblePopularAcceptanceIndicator` con `correlationIdentifier`
  propagado; `DetectSocialAnomaly` y `DetectSpendingAnomaly` alineados a `ANOMALY_THRESHOLDS`;
  `IdentifyTerritorialApprovalScore` con normalización `.trim().toUpperCase()`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.3 (`@floripa-dignidade/impact-analytics-engine`) completada:**
  - Corregido el bug matemático invertido en `AggregateTerritorialSentiment.ts` usando
    `CalculateCommunityConsensus`.
  - Exportados `AggregateBayesianImpactMetrics`, `LinkPmfExpenditureToSocialImpact`,
    `DetectSocialAnomaly` y los contratos de entrada/eficiencia/anomalía en `src/index.ts`.
  - Unificados los umbrales de anomalía (`150_000` / `0.35`) en `BayesianAlgorithm.config.ts` y
    normalizada la búsqueda territorial en `IdentifyTerritorialApprovalScore`.
  - Eliminados dobles `ReportForensicException`, re-validación redundante,
    `MULTIDIMENSIONAL_SWARM_V1`, `BAYES_ZENITH_V1.3_FLORIPA`, casteos `as string`, y reducidos todos
    los archivos a `<= 150` líneas.
  - Alineados `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro) y `README.md` bajo
    `OEDP-V18.1`.
- **`[PROYECTADO]`** Mapa opcional código IBGE $\leftrightarrow$ nombre vía
  `territorial_master_data`, atenuación temporal por antigüedad, conexión activa con el Observatorio
  / `reputation-engine` / `interaction-engine` y pruebas unitarias espejo en `tests/` (`Ola 6.3`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`,
  `@swc/helpers`.
- **Consumido por:** Preparado para `apps/floripa-dignidade`
  (`/[locale]/observatorio/gastos-publicos`), `libs/modules/reputation-engine` y
  `libs/modules/interaction-engine`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.3

- **Fórmula de consenso invertida en `AggregateTerritorialSentiment.ts`:** Corregida llamando a
  `CalculateCommunityConsensus`.
- **Barril `src/index.ts` incompleto:** Exportados todos los orquestadores, detectores y esquemas.
- **Umbrales de anomalía divergentes (`100k/0.3` vs `150k/0.35`):** Unificados en
  `BAYESIAN_ALGORITHM_CONFIGURATION.ANOMALY_THRESHOLDS`.
- **Lookup territorial frágil, `identityTrustWeightScoreNumeric`, doble reporte forense, `> 150`
  líneas, `tsconfig*.json` y `README.md`:** Todos nivelados bajo `OEDP-V18.1`.

### Mejoras Pendientes (Olas Posteriores)

1. **Traducción IBGE $\leftrightarrow$ nombre de barrio y formato `FOLDER_PER_LOCALE`
   (`ADR 0030`):**
   - _Propuesta gradual:_ Al conectar con `territorial_master_data`, mapear códigos IBGE a
     toponimias normalizadas y migrar `i18n/` plano a `i18n/<locale>/impactAnalytics.json`.
2. **Suite espejo en `tests/` (`Ola 6.3`):**
   - _Propuesta gradual:_ Añadir pruebas para cálculo bayesiano, `CalculateCommunityConsensus`,
     `AggregateTerritorialSentiment`, `DetectSocialAnomaly` y `LinkPmfExpenditureToSocialImpact`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\impact-analytics-engine
```
