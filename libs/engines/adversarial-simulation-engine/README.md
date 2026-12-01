# `@floripa-dignidade/adversarial-simulation-engine` (`v1.4.0`)

**Estándar:** `OEDP-V18.1` (`Source-First` / `Clean Paths` / `ADR 0015`)  
**Clasificación Nx:** `scope:engines` · `type:tool` · `platform:node`  
**Normas Aplicadas:** ISO/IEC 27001, ISO/IEC 11179, ISO/IEC 25010, BCP 47 (RFC 5646)

---

## 1. Propósito y Alcance

Motor de simulación adversaria en memoria del ecosistema **Floripa Dignidade**. Evalúa esquemas Zod
escalares y compuestos (`ZodObject`) inyectando un arsenal determinista de vectores SQLi, JSONB y
XSS sin realizar peticiones de red externas, consolida reportes inmutables
(`ForensicAuditReportSchema`), exporta evidencia enriquecida para **Shannon AI** en disco y emite
dictamen SRE reprobando ante brechas `CRITICAL_COLLAPSE` o `HIGH_RISK`.

## 2. Flujo de Ejecución

```mermaid
flowchart LR
  Input["ITargetSchemaDefinition[] + outputDirectory"] --> CheckDir["Validación temprana de directorio"]
  CheckDir --> Arsenal["LoadAdversarialArsenal (SQLi + XSS)"]
  Arsenal --> Fuzz["ExecuteAdversarialFuzzing + BuildStructuralFuzzCasesAction (ZodObject)"]
  Fuzz --> Consolidate["ConsolidateForensicReport"]
  Consolidate --> Export["ExportShannonForensicReport -> PersistForensicReportToDisk"]
  Export --> Verdict["EvaluateAuditIntegrityVerdict (Reprueba CRITICAL_COLLAPSE / HIGH_RISK)"]
```

## 3. Superficie Pública (`src/index.ts`)

- **Orquestadores y Simuladores:** `ExecuteSecurityAuditPipeline`, `ExecuteAdversarialFuzzing`,
  `ExportShannonForensicReport`, `ConsolidateForensicReport`, `EvaluateAuditIntegrityVerdict`,
  `MapReportToShannonPayload`.
- **Generadores:** `LoadAdversarialArsenal`, `GenerateSqlInjectionPayload`,
  `GenerateCrossSiteScriptingPayload`.
- **Contratos:** `AdversarialVulnerabilitySchema`, `ForensicAuditReportSchema`,
  `AdversarialPayloadSchema`, `AdversarialSimulationI18nSchema`, `ThreatSeverityLevelSchema`,
  `AdversarialAttackCategorySchema`, `ITargetSchemaDefinition`.

## 4. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/adversarial-simulation-engine --parallel=1
pnpm weaver:build
pnpm format:check
```
