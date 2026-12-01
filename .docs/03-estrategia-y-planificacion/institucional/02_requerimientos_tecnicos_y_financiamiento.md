# 02. REQUERIMIENTOS TÉCNICOS DE LA PLATAFORMA DE AUDITORÍA CIUDADANA Y HOJA DE RUTA DE FINANCIAMIENTO

**Código:** FD-EST-INST-02 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/data-ingestion-engine`,
`@floripa-dignidade/financial-ingestion-engine`, `@floripa-dignidade/impact-analytics-engine`,
`@floripa-dignidade/health-analysis-engine`, `@floripa-dignidade/identity`, `apps/floripa-dignidade`
(`/[locale]/observatorio/gastos-publicos`) y `database/`  
**Normas de Referencia:** Lei Federal 12.527/2011 (LAI), Lei Federal 13.019/2014 (MROSC), Lei
Federal 13.709/2018 (LGPD), ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Confiabilidad,
Exactitud y Modularidad), ISO/IEC 27001.  
**Última Evidencia Auditada:** `2026-11-22` (`libs/engines/data-ingestion-engine/*` [10 archivos],
`libs/engines/financial-ingestion-engine/*` [21],
`libs/engines/impact-analytics-engine/src/lib/logic/{LinkPmfExpenditureToSocialImpact,atomic/DetectSocialAnomaly,atomic/DetectSpendingAnomaly}.ts`,
`apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/{page,logic/CalculateObservatoryMetrics}.ts`)

---

## 1. Propósito Arquitectónico y Alcance

Este documento especifica los requerimientos técnicos estructurales que sustentan los proyectos de
financiamiento institucional de **Floripa Dignidade** hacia una **Plataforma de Auditoría Ciudadana
Universal** escalable a múltiples municipios de Brasil.

Alinea los tres ejes comprometidos en las propuestas de financiamiento —arquitectura multi-tenant,
sistema híbrido de ingesta presupuestaria y rendición de cuentas asistida por IA/participación
social— con el estado real verificado en el código fuente, separando las capacidades ya operativas
de los hitos aún pendientes de financiación e implementación.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Capacidades del Motor de Auditoría Ciudadana (_Audit Engine_)

- **`[PARCIAL]` Arquitectura Multi-Tenant por Jurisdicción (`organizationIdentifier`):**
  - La base de aislamiento existe en `@floripa-dignidade/contracts`
    (`OrganizationIdentifierSchema`), `@floripa-dignidade/identity` (`ValidateAccessIntegrity`) y
    `apps/content-manager-system` (`OrganizationsCollection`), pero los motores fiscales
    (`data-ingestion-engine`, `financial-ingestion-engine`) y
    `/[locale]/observatorio/gastos-publicos` aún no parametrizan ni segregan dinámicamente múltiples
    municipios o tenants por `organizationIdentifier`.
- **`[PARCIAL]` Sistema Híbrido de Ingesta Presupuestaria:**
  - **Tier 1 — API-First (REST Municipal):** `[IMPLEMENTADO]` en
    `@floripa-dignidade/data-ingestion-engine` (`SyncMunicipalityExpenditure` $\rightarrow$
    `FetchRemoteFiscalRecordsAction` sobre
    `https://transparencia.florianopolis.sc.gov.br/api/v1/despesas` con timeout `8000 ms`,
    certificación `PublicExpenditureSchema` en `ParseAndCertifyFiscalRecords` y respaldo de `3`
    partidas de referencia en `GetCertifiedBaselineFiscalRecords`), conectado en vivo a
    `/[locale]/observatorio/gastos-publicos/page.tsx` (`force-dynamic`).
  - **Tier 1B — Ingesta Estructurada de Planillas OSC (`.xlsx`):** `[IMPLEMENTADO]` en
    `@floripa-dignidade/financial-ingestion-engine` (`ExtractWorkbookData` con `exceljs`, ejes
    temporales columnas `3..14` fila `8`, filtro de ceros, enmascaramiento LGPD de profesionales en
    `ReportProfessionalContext` y persistencia vía `PersistFinancialLedgerToCloud` $\rightarrow$
    `TransmitFinancialBatch` en `public.project_financial_ledger`).
  - **Tier 1 Multi-Jurisdicción / GraphQL / Portales Estatales:** `[PROYECTADO]` (actualmente solo
    consulta una URL fija de Florianópolis).
  - **Tier 2 — Motor de Scraping para Portales sin API Moderna:** `[PROYECTADO]` (no existe aún
    ningún extractor HTML/PDF no estructurado en el monorepo).
- **`[PARCIAL]` Fiscalización Asistida por Inteligencia Artificial y Termómetro de Impacto:**
  - `[IMPLEMENTADO]` en infraestructura base: `@floripa-dignidade/health-analysis-engine` (Google
    Gemini `gemini-3.8-flash` y Hugging Face Router `Qwen/Qwen2.5-7B-Instruct`),
    `@floripa-dignidade/impact-analytics-engine` (`GenerateImpactAnalyticsReport`,
    `LinkPmfExpenditureToSocialImpact`, `DetectSocialAnomaly`, `DetectSpendingAnomaly`) y módulos
    ciudadanos (`interaction-engine`, `reputation-engine`).
  - `[PROYECTADO]` en caso de uso presupuestario: no existe todavía módulo de comparación de precios
    de mercado vs. valor contratado ni integración activa de `LinkPmfExpenditureToSocialImpact` /
    `DetectSocialAnomaly` en el Observatorio.

### 2.2. Estado Real de los Hitos del Roadmap Institucional

| Hito del Roadmap       | Descripción Objetivo                                                               | Estado Real Verificado en Código                                                                                                                                                                                                  |
| :--------------------- | :--------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Fase A (Identity)**  | Integración total con `gov.br` (Niveles `Prata`/`Ouro`).                           | `[PROYECTADO]` (`IdentityTrustLevelEnum` y firmas HMAC `fd1.*` existen, sin OIDC `gov.br` conectado; `03_integracion_oidc_gov_br.md`).                                                                                            |
| **Fase B (Ingestion)** | Automatización de captura de `E-Pública` y Portales de Transparencia estatales.    | `[PARCIAL]` (`SyncMunicipalityExpenditure` consulta `E-PUBLICA` de Florianópolis bajo demanda en RSC y `ExtractWorkbookData` ingiere `.xlsx` vía CLI; sin cron multi-municipio ni Tier 2 scraping).                               |
| **Fase C (Social)**    | Despliegue del "Termómetro de Impacto" para validación comunitaria de inversiones. | `[PARCIAL]` (lógica bayesiana y cruces existen en `impact-analytics-engine` y reacciones/evaluaciones en `interaction-engine`/`reputation-engine`, pero desconectados del Observatorio y sin tabla de reputación en `database/`). |

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Validación Estructural Individual (_Process-or-Skip_):**
   - Toda ingesta remota (`ParseAndCertifyFiscalRecords`) certifica cada registro contra
     `PublicExpenditureSchema.safeParse()`, descartando registros corruptos con señal `WARNING` sin
     abortar el dashboard ciudadano.
2. **Resiliencia Cloud y Contención de Latencia (`SRE`):**
   - Las consultas a portales gubernamentales (`FetchRemoteFiscalRecordsAction`, `8000 ms`) y cargas
     masivas PostgREST (`TransmitFinancialBatch`, `30_000 ms`) deben usar `AbortSignal.timeout(...)`
     y conmutar en lectura ciudadana a contingencia certificada
     (`GetCertifiedBaselineFiscalRecords`) antes de devolver HTTP `500`.
3. **Privacidad LGPD en Ingesta y Visualización:**
   - Los documentos fiscales mostrados en el Observatorio se enmascaran en servidor vía
     `MaskCitizenIdentity`, y los nombres de profesionales leídos de planillas `.xlsx` se reducen a
     iniciales en `ReportProfessionalContext.ts` antes de emitirse a telemetría.
4. **Fronteras Modulares (`eslint.config.mjs`):**
   - Los motores en `libs/engines/*` (`scope:engines`) consumen `contracts`, `core` y `shared`,
     teniendo estrictamente prohibido importar módulos de dominio (`scope:modules`) o aplicaciones
     (`scope:app`).

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Dependencia Cruzada en `data-ingestion-engine/package.json` y Hardcoding
   Municipal:**
   - `libs/engines/data-ingestion-engine/package.json` declara
     `"@floripa-dignidade/territorial-engine": "workspace:*"` (`scope:engines` $\rightarrow$
     `scope:modules`, cruce prohibido si se importara) y `@floripa-dignidade/environment-validator`
     sin consumir ninguno de los dos en `src/`.
   - `MUNICIPAL_OPEN_DATA_ENDPOINT_URL_LITERAL` apunta exclusivamente a Florianópolis y
     `observatorio/gastos-publicos/page.tsx` fija `'florianopolis'` y `'01/2026'..'04/2026'` en
     duro; `FetchRemoteFiscalRecordsAction.ts` envía `'X-Correlation-Identifier'` en lugar de
     `'X-Floripa-Correlation-ID'`.
   - `data-ingestion-engine/project.json` declara `outputs` hacia `dist/out-tsc/` en `typecheck` sin
     `--noEmit` explícito.
2. **`[BRECHA_DETECTADA]` Errores de Contrato y Configuración en `financial-ingestion-engine`:**
   - `TransmitFinancialBatch.ts` (`185` líneas) realiza `POST` a `/rest/v1/project_financial_ledger`
     con `Prefer: return=minimal, resolution=merge-duplicates` **sin
     `?on_conflict=organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal`**,
     impidiendo el upsert idempotente en PostgREST; además duplica la clave
     `'FINANCIAL_INGESTION.LOGS.SYNC_SUCCESS'` emitida por `PersistFinancialLedgerToCloud.ts`.
   - `PersistFinancialLedgerToCloud.ts` invoca `@deprecated ValidateEnvironmentAduana()`.
   - `ProjectFinancialRecordSchema` fija valores por defecto de una única entidad/proyecto
     (`'ASSOCIAÇÃO ALBERTO DE SOUZA'`, `'PROJETO RUMO CERTO'`), y `BrazilianCurrencyParserSchema`
     elimina `.` (`[^\d,-]`) multiplicando x100 si recibiera cifras decimales con punto
     (`"1500.50"`).
   - `ExtractWorkbookData.ts` (`191` líneas) conserva `finalSovereignBatchSnapshot`; `package.json`
     declara `1.0.0` vs `1.2.0` en `src/index.ts`; y `README.md` / comentarios conservan `Zenith`,
     `Sovereign`, `Aduana`, `Neural Sentinel` y `sangre digital` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
3. **`[BRECHA_DETECTADA]` Desconexión y Umbrales Divergentes en el Termómetro de Impacto
   (`impact-analytics-engine`):**
   - `LinkPmfExpenditureToSocialImpact.ts` (`204` líneas) y `DetectSocialAnomaly.ts` (`211` líneas)
     no están exportados en `libs/engines/impact-analytics-engine/src/index.ts` ni conectados al
     Observatorio.
   - Coexisten tres umbrales de anomalía distintos sin unificación: `DetectSpendingAnomaly.ts`
     (`amount > 100_000 && trust < 0.3`), `DetectSocialAnomaly.ts`
     (`amount > 150_000 && trust < 0.35`) y `CalculateObservatoryMetrics.ts`
     (`lastAnomalyScoreNumeric > 0.7`).
4. **`[BRECHA_DETECTADA]` Desfase en `.docs-projects/` (Pendiente de Reconciliación en Fase 6.1):**
   - Las fichas `.docs-projects/libs/engines/data-ingestion-engine/CONTEXT-data-ingestion-engine.md`
     y `CONTEXT-financial-ingestion-engine.md` describen símbolos y tablas heredados que no
     corresponden al código real actual verificado en este estándar.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/data-ingestion-engine,@floripa-dignidade/financial-ingestion-engine,@floripa-dignidade/impact-analytics-engine,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Saneamiento Inmediato de Motores Existentes (Corto Plazo — Pre-Financiamiento):**
   - Retirar `@floripa-dignidade/territorial-engine` y `@floripa-dignidade/environment-validator` de
     `libs/engines/data-ingestion-engine/package.json` y alinear su `project.json` (`--noEmit`).
   - Añadir
     `?on_conflict=organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal`
     en `TransmitFinancialBatch.ts`, reemplazar `ValidateEnvironmentAduana()` por
     `ValidateEnvironmentContract()` en `PersistFinancialLedgerToCloud.ts`, parametrizar
     organización/proyecto en `ExtractWorkbookData.ts` y purgar símbolos `*Sovereign*` / `Aduana` /
     `Zenith`.
   - Exportar `LinkPmfExpenditureToSocialImpact` y `DetectSocialAnomaly` en
     `impact-analytics-engine/src/index.ts`, unificando los umbrales de anomalía en
     `BayesianAlgorithm.config.ts`.
2. **Parametrización Multi-Municipio de Tier 1 (Mediano Plazo — Fase B):**
   - Sustituir `MUNICIPAL_OPEN_DATA_ENDPOINT_URL_LITERAL` por un catálogo/registro de adaptadores
     por código IBGE municipal (`organizationIdentifier` + `ibge_id`), permitiendo que
     `SyncMunicipalityExpenditure` y el Observatorio auditen múltiples jurisdicciones de Santa
     Catarina/Brasil desde el mismo núcleo.
3. **Motor Tier 2 (Scraping Resiliente), Benchmarking de Precios IA y Termómetro Social (Largo Plazo
   — Financiado):**
   - Implementar conectores de extracción estructurada para portales municipales sin API REST (con
     allowlist anti-SSRF estricta y límites de memoria).
   - Conectar `@floripa-dignidade/health-analysis-engine` con tablas de referencia pública (PNCP /
     compras públicas) para detectar sobreprecios automatizados y enlazar el Termómetro de Impacto
     (`LinkPmfExpenditureToSocialImpact`) con la interfaz del Observatorio.
