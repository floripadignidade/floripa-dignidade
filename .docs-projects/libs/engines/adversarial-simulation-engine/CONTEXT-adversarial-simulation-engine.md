# CONTEXT-adversarial-simulation-engine — Motor de Simulación Adversaria y Red Team Offline (`libs/engines/adversarial-simulation-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/adversarial-simulation-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/engines/adversarial-simulation-engine/CONTEXT-adversarial-simulation-engine.md`
- **Paquete:** `@floripa-dignidade/adversarial-simulation-engine` (`v1.4.0` sincronizada en
  `package.json` y `ADVERSARIAL_SIMULATION_ENGINE_VERSION`, `private: true`, `type: "module"`,
  `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:engines`, `type:tool`, `platform:node`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/adversarial-simulation-engine`
    (`tsc -p libs/engines/adversarial-simulation-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/adversarial-simulation-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/adversarial-simulation-engine` (`@nx/js:swc`
    $\rightarrow$ `dist/libs/engines/adversarial-simulation-engine`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (Contención offline
  sin red real), ADR 0030 (`i18n/` trilingüe), ISO/IEC 27001, ISO/IEC 11179, ISO/IEC 25010.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Ejecutar simulaciones ofensivas en memoria sin tráfico HTTP externo
  contra esquemas Zod escalares y compuestos (`ZodObject`), consolidar hallazgos forenses
  (`ForensicAuditReportSchema`), exportarlos a disco para Shannon AI y emitir dictamen SRE
  reprobando ante brechas `CRITICAL_COLLAPSE` o `HIGH_RISK`.
- **Lo que SÍ hace:**
  - Genera un arsenal de `8` vectores (`LoadAdversarialArsenal`: `4` SQLi/JSONB + `4` XSS/URI/Hex).
  - Desenvuelve wrappers Zod (`ZodReadonly`, `ZodOptional`, `ZodNullable`, `ZodDefault`), sintetiza
    objetos base válidos y ejecuta fuzzing estructural propiedad por propiedad sobre `ZodObject`
    (`BuildStructuralFuzzCasesAction` $\rightarrow$ `ExecuteAdversarialFuzzing`), detectando también
    excepciones lanzadas dentro de `.transform()` / `.refine()`.
  - Valida `outputDirectoryLiteral` al inicio de `ExecuteSecurityAuditPipeline` antes de iniciar el
    fuzzing y evita reportes forenses duplicados sobre `GlobalBaseException`.
  - Consolida marcas monotónicas o Unix Epoch (`ConsolidateForensicReport`), exporta
    `shannon-report-<uuid>.json` (`ExportShannonForensicReport`) y reprueba el veredicto en
    `EvaluateAuditIntegrityVerdict` ante `CRITICAL_COLLAPSE` o `HIGH_RISK` (en línea con
    `MapReportToShannonPayload`).
  - Provee diccionarios trilingües (`pt-BR`, `es-ES`, `en-US`) certificados por
    `AdversarialSimulationI18nSchema` (`.readonly()` integral) y consumidos por el pipeline.
- **Lo que NO hace:**
  - Nunca realiza peticiones HTTP ni ataques contra servicios cloud/productivos (`platform:node`
    exclusivo para `tools`, `scripts` y CI, nunca en bundles web cliente).
  - No implementa adaptadores `SARIF` ni generadores de ataques temporales (`TimingAttack`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Contención Offline (`ADR 0015`):** Todo fuzzing ocurre en memoria; el único I/O físico es
   escritura local de reportes JSON vía `PersistForensicReportToDisk`.
2. **Cobertura Estructural (`ZodObject`):** Todo `ZodObject` objetivo es fuzzeado en sus propiedades
   internas para impedir falsos negativos por rechazo de tipo objeto vs string.
3. **Coherencia de Veredicto:** `EvaluateAuditIntegrityVerdict`, `ExecuteSecurityAuditPipeline` y
   `MapReportToShannonPayload` bloquean/reprueban ante cualquier hallazgo `CRITICAL_COLLAPSE` o
   `HIGH_RISK`.
4. **Inmutabilidad Integral:** `AdversarialPayloadSchema`, `AdversarialVulnerabilitySchema`,
   `ForensicAuditReportSchema` (incluyendo `detectedVulnerabilitiesCollection`) y
   `AdversarialSimulationI18nSchema` (incluyendo `logs`, `threatLevels`, `audit`) aplican
   `.readonly()`.
5. **Barril Nominal y Source-First (`OEDP-V18.1`):** `src/index.ts` exporta nominalmente contratos,
   generadores, simulador y orquestadores (cero `export *`); `tsconfig*.json` fija
   `composite: false`, `noEmit: true`, `declaration: false`, `"types": ["node"]`,
   `"lib": ["ES2022"]`, cero `"references"`, cero `outDir`, y `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`24` archivos)

```text
libs/engines/adversarial-simulation-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.4.0)
    └── lib/
        ├── schemas/
        │   ├── AdversarialVulnerability.schema.ts              # 4 severidades + 6 categorías + AdversarialVulnerabilitySchema
        │   └── ForensicAuditReport.schema.ts                   # Contenedor maestro (.readonly() en array y raíz)
        ├── i18n/
        │   ├── AdversarialSimulationI18n.schema.ts             # Contrato Zod (.readonly() integral)
        │   └── {pt-BR, es-ES, en-US}.json                      # Silos planos LEGACY_FLAT_FILE purgados
        ├── generators/
        │   ├── schemas/AdversarialPayload.schema.ts            # Contrato de vector malicioso
        │   ├── GenerateSqlInjectionPayload.ts                  # 4 vectores SQLi / JSONB
        │   ├── GenerateCrossSiteScriptingPayload.ts            # 4 vectores XSS / javascript: / Hex
        │   └── atomic/LoadAdversarialArsenal.ts                # Consolida los 8 vectores
        ├── simulators/
        │   ├── atomic/FuzzZodObjectProperties.ts               # Síntesis de objeto base + fuzzing por propiedad ZodObject
        │   └── ExecuteAdversarialFuzzing.ts                    # Fuzzing escalar/estructural + captura de excepciones (<= 150)
        ├── adapters/
        │   ├── ExportShannonForensicReport.ts                  # Orquestador de exportación Shannon AI (<= 145)
        │   └── atomic/
        │       ├── MapReportToShannonPayload.ts                # Inyecta _shannonDirectives
        │       └── PersistForensicReportToDisk.ts              # Escritura node:fs/promises JSON
        └── orchestrators/
            ├── ExecuteSecurityAuditPipeline.ts                 # Validación temprana directorio + pipeline (<= 150)
            └── atomic/
                ├── ConsolidateForensicReport.ts                # Ensamblaje y cálculo temporal ISO
                └── EvaluateAuditIntegrityVerdict.ts            # Reprueba ante CRITICAL_COLLAPSE o HIGH_RISK
```

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.7 (`@floripa-dignidade/adversarial-simulation-engine`) completada:**
  - Fuzzing estructural de propiedades internas en `ZodObject` (`FuzzZodObjectProperties.ts`) y
    captura de excepciones en `.transform()`/`.refine()` dentro de `ExecuteAdversarialFuzzing.ts`.
  - Reprobación de veredicto ante `CRITICAL_COLLAPSE` y `HIGH_RISK` en
    `EvaluateAuditIntegrityVerdict.ts` y `ExecuteSecurityAuditPipeline.ts`.
  - Validación temprana de `outputDirectoryLiteral`, reporte único y telemetría desde `pt-BR.json`
    en `ExecuteSecurityAuditPipeline.ts` (`<= 150` líneas).
  - Barril nominal completo (`v1.4.0`), `.readonly()` integral en esquemas e `i18n/`,
    `package.json`, `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro), `README.md`
    y purga léxica bajo `OEDP-V18.1`.
- **`[PROYECTADO]`** Integración CLI en `libs/tools` / `scripts/` (Ola 6), migración de `i18n/` a
  `FOLDER_PER_LOCALE` y suite espejo en `tests/src/lib/engines/adversarial-simulation-engine/`
  (`Ola 6.3`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `node:fs/promises`,
  `node:path`, `zod` (`^3.25.76`), `@swc/helpers`.
- **Consumido por:** Preparado para `libs/tools` y `scripts/` en CI/CD.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.7

- **Falso negativo sobre `ZodObject` y excepciones silenciosas en `.transform()`/`.refine()`:**
  Resuelto mediante `FuzzZodObjectProperties.ts` y `ExecuteAdversarialFuzzing.ts`.
- **Contradicción de veredicto ante `HIGH_RISK`, validación tardía de directorio y doble
  `ReportForensicException`:** Resueltos en `EvaluateAuditIntegrityVerdict.ts` y
  `ExecuteSecurityAuditPipeline.ts`.
- **Barril `export *`, falta de `.readonly()`, `> 150` líneas, `README.md` y deuda `OEDP-V18.1`:**
  Nivelados al `100%`.

### Mejoras Pendientes (Olas Posteriores)

1. **Retiro de alias `@deprecated ITargetAduanaDefinition` / `targetAduanaSchema` y formato
   `FOLDER_PER_LOCALE`:** Programado para limpieza final junto con pruebas espejo en `tests/`
   (`Ola 6.3`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\adversarial-simulation-engine
```
