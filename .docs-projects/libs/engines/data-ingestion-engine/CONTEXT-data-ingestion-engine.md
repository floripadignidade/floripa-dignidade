# CONTEXT-data-ingestion-engine — Motor de Ingesta Fiscal Municipal (`libs/engines/data-ingestion-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/data-ingestion-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/engines/data-ingestion-engine/CONTEXT-data-ingestion-engine.md`
- **Paquete:** `@floripa-dignidade/data-ingestion-engine` (`v1.2.1` sincronizada en `package.json` y
  `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:engines`, `type:data`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/data-ingestion-engine`
    (`tsc -p libs/engines/data-ingestion-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/data-ingestion-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/data-ingestion-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/data-ingestion-engine`)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010,
  ADR 0035 (`02_periodico_transparencia_secretarias_y_carrusel_hero.md`).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Adquirir, validar perimetralmente y certificar contra el contrato SSOT
  `PublicExpenditureSchema` las partidas presupuestarias de portales abiertos municipales (PMF /
  `E-PUBLICA`), garantizando disponibilidad continua mediante contingencia certificada en memoria
  ante caídas o latencia de la API gubernamental.
- **Lo que SÍ hace:**
  - Valida parámetros de municipio y rango `MM/AAAA` con `.trim()`, `.describe()` y `.readonly()` en
    `periodRange` (`SyncMunicipalityExpenditureParametersSchema`).
  - Consulta vía `fetch` el endpoint JSON municipal con timeout SRE de `8000 ms`, cabecera estándar
    `X-Floripa-Correlation-ID` y correlación normalizada vía `ResolveCorrelationIdentifier`.
  - Ejecuta validación individual _Process-or-Skip_ sobre cada registro recibido
    (`ParseAndCertifyFiscalRecords`), descartando ítems malformados con señal `WARNING` y metadatos
    congelados.
  - Conmuta automáticamente al baseline certificado e inmutable de `3` partidas de Florianópolis
    (`GetCertifiedBaselineFiscalRecords`, validado con esquemas nominales sin casteos `as`) si la
    respuesta HTTP falla, excede timeout o retorna vacía.
  - Mide latencia total con `TraceExecutionTime` y re-exporta nominalmente los contratos
    `PublicExpenditure*` desde `@floripa-dignidade/contracts`.
- **Lo que NO hace:**
  - No realiza scraping HTML/CSV ni procesa hojas Excel `.xlsx` de proyectos OSC (responsabilidad de
    `@floripa-dignidade/financial-ingestion-engine`).
  - No persiste registros en Supabase ni gestiona enmascaramiento LGPD de UI (el enmascarado de
    CNPJ/CPF ocurre en el Server Component consumidor `ExpenditureTableRow.tsx`).
  - No lee `process.env`, no declara dependencias de `scope:modules` ni posee diccionario `i18n/`
    propio.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Resiliencia Fail-Soft en adquisición remota:** Una falla del portal municipal (`!response.ok`,
   timeout `> 8000 ms`, error de red o payload vacío) **nunca** debe tumbar la carga del
   Observatorio; emite señal `WARNING` (`REMOTE_FETCH_FALLBACK_TRIGGERED` con `Object.freeze`) y
   devuelve el baseline certificado.
2. **Validación individual _Process-or-Skip_:** Ningún registro externo ingresa sin superar
   `PublicExpenditureSchema.safeParse()`. Los registros corruptos se descartan individualmente
   emitiendo `CORRUPTED_FISCAL_RECORD_DROPPED`.
3. **Contención de errores de dominio y cero casteos `as`:** Todos los identificadores nominales
   (`ModuleIdentifierSchema`, `OperationCodeSchema`, `PublicExpenditureIdentifierSchema`,
   `TerritorialTechnicalIdentifierSchema`, `ProviderTaxIdentifierSchema`) se validan con `.parse()`
   y toda correlación pasa por `ResolveCorrelationIdentifier`.
4. **Source-First puro:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`,
   `"include": ["src/**/*.ts", "src/**/*.json"]`, cero `"references"` y cero `"outDir"` residual;
   `project.json` ejecuta `tsc --noEmit` sin `outputs` en `dist/out-tsc/`.
5. **Fronteras Nx (`scope:engines`):** Consume únicamente `@floripa-dignidade/contracts`,
   `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry` y `zod` (retiradas
   `@floripa-dignidade/territorial-engine` y `@floripa-dignidade/environment-validator`).

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`11` archivos)

```text
libs/engines/data-ingestion-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                 # Master Barrel (v1.2.1 + re-exports PublicExpenditure)
    └── lib/
        └── logic/
            ├── atoms/
            │   ├── schemas/
            │   │   └── SyncMunicipalityExpenditure.schema.ts    # Endpoint, timeout 8000ms y parámetros (.readonly() en periodRange)
            │   ├── FetchRemoteFiscalRecordsAction.ts            # Cliente HTTP GET (X-Floripa-Correlation-ID + 8s + fallback)
            │   ├── GetCertifiedBaselineFiscalRecords.ts         # Contingencia SRE inmutable con 3 partidas certificadas PMF
            │   └── ParseAndCertifyFiscalRecords.ts              # Validación individual PublicExpenditureSchema.safeParse()
            └── orchestrators/
                └── SyncMunicipalityExpenditure.ts               # Orquestador bajo TraceExecutionTime + ResolveCorrelationIdentifier
```

### 4.2. Ficha Funcional por Aparato

#### A. `src/index.ts` (`54` líneas)

- **Propósito:** Punto único de exportación nominal del paquete bajo `OEDP-V18.1`.
- **Exportaciones:** `DATA_INGESTION_ENGINE_VERSION = '1.2.1'`, `SyncMunicipalityExpenditure`,
  `SyncMunicipalityExpenditureParametersSchema`, `type ISyncMunicipalityExpenditureParameters` y
  re-exportaciones nominales ordenadas alfabéticamente desde `@floripa-dignidade/contracts`.

#### B. `src/lib/logic/orchestrators/SyncMunicipalityExpenditure.ts` (`148` líneas)

- **Propósito:** Orquestar la sincronización fiscal municipal con latencia medida y correlación
  unificada.
- **Lógica:** Resuelve `correlationIdentifier` vía
  `ResolveCorrelationIdentifier(synchronizationParametersSnapshot?.correlationIdentifier ?? correlationIdentifierFallback)`
  $\rightarrow$ `TraceExecutionTime` $\rightarrow$ `validateSynchronizationParametersAction`
  (`ValidationException` ante fallo) $\rightarrow$ `FetchRemoteFiscalRecordsAction` $\rightarrow$
  `ParseAndCertifyFiscalRecords` $\rightarrow$ telemetría `INFO`
  (`EXPENDITURES_SYNC_NOMINAL_SUCCESS`) con `Object.freeze`. Propaga `GlobalBaseException` o
  envuelve fallos imprevistos en `InternalSystemException` tras señal `CRITICAL`.

#### C. `src/lib/logic/atoms/schemas/SyncMunicipalityExpenditure.schema.ts` (`62` líneas)

- **Propósito:** Definir constantes de red (`8000 ms`, endpoint PMF) y
  `SyncMunicipalityExpenditureParametersSchema` (`.trim()`, `.describe()`, `.readonly()` tanto en
  `periodRange` como en el esquema raíz).

#### D. `src/lib/logic/atoms/FetchRemoteFiscalRecordsAction.ts` (`121` líneas)

- **Propósito:** Construir URL PMF (`buildMunicipalRequestUrlAction`), ejecutar `GET`
  (`requestMunicipalFiscalRecordsAction`) con `'X-Floripa-Correlation-ID'` y
  `AbortSignal.timeout(8000)`, y conmutar con señal `WARNING` (`Object.freeze`) a
  `GetCertifiedBaselineFiscalRecords()` si falla o llega vacío.

#### E. `src/lib/logic/atoms/GetCertifiedBaselineFiscalRecords.ts` (`114` líneas)

- **Propósito:** Proveer `3` registros institucionales inmutables (`Object.freeze`) de respaldo para
  Florianópolis con identificadores validados vía `.parse()` sin casteos `as`.

#### F. `src/lib/logic/atoms/ParseAndCertifyFiscalRecords.ts` (`63` líneas)

- **Propósito:** Iterar registros crudos aplicando `PublicExpenditureSchema.safeParse()`, descartar
  inválidos con señal `WARNING` (`Object.freeze`) y `ResolveCorrelationIdentifier`, y devolver
  `IPublicExpenditure[]`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.1 (`@floripa-dignidade/data-ingestion-engine`) completada:**
  - `SyncMunicipalityExpenditure.schema.ts`: `.readonly()` en `periodRange`, `.trim()` y
    `.describe()` completos.
  - `FetchRemoteFiscalRecordsAction.ts`: cabecera `'X-Floripa-Correlation-ID'`,
    `ResolveCorrelationIdentifier`, `.parse()` y `Object.freeze`.
  - `GetCertifiedBaselineFiscalRecords.ts` & `ParseAndCertifyFiscalRecords.ts`: eliminados casteos
    `as`, incorporado `ResolveCorrelationIdentifier` y sellado `Object.freeze`.
  - `SyncMunicipalityExpenditure.ts` & `src/index.ts`: `ResolveCorrelationIdentifier`, `.parse()`,
    `Object.freeze`, preservación de `GlobalBaseException`, ordenación alfabética y purga de
    comentarios heredados (`SANEADO Zenith`, `Enjambre`).
  - `package.json` (retiradas `@floripa-dignidade/territorial-engine` y
    `@floripa-dignidade/environment-validator`), `project.json` (`tsc --noEmit` sin
    `dist/out-tsc/`), `tsconfig*.json` (_Source-First_ puro) y `README.md` (`OEDP-V18.1`).
- **`[IMPLEMENTADO]`** Integración en producción dentro de
  `apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/page.tsx`.
- **`[PARCIAL]`** Parametrización multi-municipio: `municipalitySlugLiteral` existe en el contrato,
  pero `MUNICIPAL_OPEN_DATA_ENDPOINT_URL_LITERAL` apunta actualmente solo a Florianópolis.
- **`[PROYECTADO]`** Registro multi-municipio de endpoints en Tier 1 (`ADR 0035`), persistencia
  histórica en Supabase (`04_*.sql`), pruebas unitarias espejo en `tests/` y retiro del alias puente
  `@floripa-dignidade/pmf-open-data-engine` en `tsconfig.base.json` (`Ola 6`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Consumido por:**
  `apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/page.tsx`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.1

- **Dependencia ilegal `scope:engines` $\rightarrow$ `scope:modules` y paquete sin uso:** Retiradas
  `@floripa-dignidade/territorial-engine` y `@floripa-dignidade/environment-validator` de
  `package.json`.
- **Cabecera HTTP y correlación unificada:** Corregida `'X-Correlation-Identifier'` $\rightarrow$
  `'X-Floripa-Correlation-ID'` en `FetchRemoteFiscalRecordsAction.ts` y unificado
  `ResolveCorrelationIdentifier` en todos los átomos y el orquestador.
- **Inmutabilidad, `.parse()` y purga léxica:** Sellado `.readonly()` en `periodRange`, eliminados
  casteos `as`, sellado `Object.freeze` en retornos y telemetría, y purgados comentarios heredados.
- **Manifiestos, _Source-First_ y documentación:** `project.json` (`--noEmit`), `tsconfig*.json` sin
  `"references"` ni `"outDir"`, y creación de `README.md` bajo `OEDP-V18.1`.

### Mejoras Pendientes (Evolutivo / Olas Posteriores)

1. **Parametrización multi-municipio (`[PROYECTADO]`):**
   - _Propuesta gradual:_ Introducir mapa de endpoints por `municipalitySlugLiteral` cuando se
     habiliten nuevas jurisdicciones de Santa Catarina en el Observatorio.
2. **Suite espejo en `tests/` (`Ola 6.3`) y retiro de alias puente (`Ola 6.1`):**
   - _Propuesta gradual:_ Añadir specs en `tests/src/lib/engines/data-ingestion-engine/` cubriendo
     `FetchRemoteFiscalRecordsAction` (timeout/fallback) y `ParseAndCertifyFiscalRecords`
     (_Process-or-Skip_), y retirar `@floripa-dignidade/pmf-open-data-engine` en
     `tsconfig.base.json` / `apps/floripa-dignidade/tsconfig.app.json`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\data-ingestion-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\observatorio\gastos-publicos\page.tsx
```
