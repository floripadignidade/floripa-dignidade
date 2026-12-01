# 02. PERIÓDICO CÍVICO DE TRANSPARENCIA POR SECRETARÍAS, HERO CARRUSEL E INGESTA FISCAL

**Código:** ADR 0035 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL (`[IMPLEMENTADO]` UI accesible, Observatorio
e ingestas base · `[PARCIAL]` portadas S3, RBAC y reconciliación de tablas)  
**Ámbito de Aplicación:** `apps/floripa-dignidade` (`/[locale]/transparencia`,
`/[locale]/observatorio/gastos-publicos`), `@floripa-dignidade/contracts`
(`PublicExpenditure.schema.ts`), `@floripa-dignidade/data-ingestion-engine`,
`@floripa-dignidade/financial-ingestion-engine`, `@floripa-dignidade/shared-ui-foundry`,
`@floripa-dignidade/telemetry`  
**Normas de Referencia:** W3C WCAG 2.2 Nivel AAA (1.4.3/1.4.6 Contraste `>= 7:1`, 2.1.1/2.1.2
Teclado, 2.2.2 Pausa/Movimiento, 2.5.5 Área táctil `>= 44x44 px`), W3C WAI-ARIA APG (_Carousel
Pattern_), Core Web Vitals (`LCP <= 1.2 s`, `CLS = 0`, `INP <= 200 ms`), ISO/IEC 11179, ISO/IEC
25010, LGPD (Lei 13.709/2018), LAI (Lei 12.527/2011) y MROSC (Lei 13.019/2014).  
**Última Evidencia Auditada:** `2026-11-22`
(`apps/floripa-dignidade/src/app/[locale]/transparencia/*` [22 archivos],
`apps/floripa-dignidade/src/app/[locale]/observatorio/*` [20],
`libs/contracts/src/lib/financial/PublicExpenditure.schema.ts`,
`libs/engines/data-ingestion-engine/src/*` [6], `libs/engines/financial-ingestion-engine/src/*`
[16], `database/02_ecosystem_operational_ledgers.sql`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar gobierna la interfaz periodística y los flujos de fiscalización presupuestaria del
ecosistema **Floripa Dignidade** en dos frentes acoplados funcionalmente:

1. **Periódico Cívico de Transparencia Activa (`/[locale]/transparencia`):** Primera plana con
   **Hero Carrusel Editorial** accesible (WCAG 2.2 SC 2.2.2), filtros interactivos por secretaría
   municipal sin recarga (`CLS = 0`), cuadernos sectoriales y sello metodológico LAI/MROSC/LGPD.
2. **Observatorio de Gastos Públicos e Ingesta Fiscal (`/[locale]/observatorio/gastos-publicos`,
   `data-ingestion-engine` y `financial-ingestion-engine`):** Adquisición resiliente de datos
   municipales (E-Pública / Portal de Transparência PMF), ingesta de matrices presupuestarias
   `.xlsx` hacia `public.project_financial_ledger`, enmascaramiento de documentos fiscales (LGPD) y
   cálculo de indicadores de riesgo algorítmico.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Periódico Cívico y Carrusel Hero (`apps/floripa-dignidade/src/app/[locale]/transparencia/`)

- `[IMPLEMENTADO]` **Orquestador RSC y Respaldos (`page.tsx` + `logic/*`):**
  - Valida `[locale]` contra `SupportedLocaleSchema`, mide con `TraceExecutionTime`, carga
    diccionario mediante `LoadTransparencyPageDictionary` (cascada ADR 0030 con respaldos por idioma
    `Portuguese`/`Spanish`/`EnglishTransparencyFallback.ts` + `FallbackArticleSpecifications.ts`), y
    genera metadatos SEO + `hreflang` en `BuildTransparencyPageMetadata.ts`.
- `[IMPLEMENTADO]` **Hero Carrusel Accesible (`TransparencyHeroCarousel.tsx`,
  `TransparencyHeroCarouselSlide.tsx`, `TransparencyHeroCarouselControls.tsx`,
  `useTransparencyHeroCarousel.ts`, `TransparencyHeroCarouselLogic.ts`):**
  - Rotación automática fijada en `5000 ms`
    (`HERO_CAROUSEL_AUTOPLAY_INTERVAL_IN_MILLISECONDS_QUANTITY`, rango Zod `[4000..30000]`).
  - Pausa automática y manual (WCAG 2.2 SC 2.2.2): botón visible `Pause`/`Play`, `:hover`
    (`onPointerEnter`/`onPointerLeave`), foco de teclado (`onFocusCapture`/`onBlurCapture`), pestaña
    oculta (`visibilitychange`) y `prefers-reduced-motion: reduce`.
  - Semántica WAI-ARIA APG: `role="region"`, `aria-roledescription`, `aria-live="off"` en
    auto-avance y `"polite"` ante navegación manual, `role="group"` en slides, `aria-hidden` +
    `inert` en diapositivas ocultas.
  - Geometría y contraste: `min-h-[520px] lg:min-h-[580px]` (`CLS = 0`), gradiente oscuro `#001E3D`
    / `#002244` (`>= 7:1`), controles laterales `48x48 px` (`touch-target-min`), puntos `44x44 px`,
    `loading="eager"` + `fetchPriority="high"` en slide `0` y `loading="lazy"` en los siguientes
    cuando existe `coverImageUrlLiteral`.
- `[IMPLEMENTADO]` **Cuadernos Sectoriales e Independencia (`TransparencySecretariatsExplorer.tsx`,
  `SecretariatFilterTabs.tsx`, `SecretariatDeskSection.tsx`, `TransparencyEditorialStatusBadge.tsx`,
  `TransparencyMethodologyBanner.tsx`):**
  - Barra `sticky top-20 z-30` con conmutación instantánea entre `ALL` y `3` secretarías
    (`SOCIAL_ASSISTANCE`, `PUBLIC_HEALTH`, `INFRASTRUCTURE_SANITATION`), tarjetas con insignia
    (`VERIFIED_AUDIT`, `MONITORING_ACTIVE`, `CRITICAL_ALERT`), emisión SRE por interacción y banner
    legal LAI/MROSC/LGPD.
- `[PROYECTADO]` **Portadas Fotográficas `media-vault` S3 e Ingesta Editorial desde CMS:**
  `TransparencyPage.i18n.schema.ts` ya valida `coverImageUrlLiteral` y `coverImageAltLiteral`, pero
  `transparency.json` carece aún de imágenes remotas asignadas y de conexión con Payload CMS.

### 2.2. Observatorio de Gastos Públicos y Motores de Ingesta (`observatorio/`, `contracts`, `engines/`)

- `[IMPLEMENTADO]` **Observatorio Fiscal Dinámico
  (`apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/`, `16` archivos +
  `observatorio/i18n/` `4` archivos):**
  - `page.tsx` (`export const dynamic = 'force-dynamic'`): ejecuta `ValidateObservatoryAccess` fuera
    de `TraceExecutionTime` y `try/catch` (preservando `NEXT_REDIRECT`), sincroniza partidas
    (`SyncMunicipalityExpenditure` para `florianopolis`, `01/2026..04/2026`), calcula volumen total,
    territorios únicos y anomalías (`> 0.7`) en `CalculateObservatoryMetrics.ts`, enmascara CNPJ/CPF
    en servidor con `MaskCitizenIdentity(..., 'BRAZILIAN_DOCUMENT')` dentro de
    `ExpenditureTableRow.tsx` (Async RSC) y clasifica salud en `AiAuditBadge.tsx` (`< 0.3`). Degrada
    sin HTTP `500` ante fallos externos.
- `[IMPLEMENTADO]` **Contrato e Ingesta Municipal (`PublicExpenditure.schema.ts` +
  `@floripa-dignidade/data-ingestion-engine`):**
  - `SyncMunicipalityExpenditure` valida parámetros (`SyncMunicipalityExpenditureParametersSchema`),
    consulta `https://transparencia.florianopolis.sc.gov.br/api/v1/despesas`
    (`FetchRemoteFiscalRecordsAction`, timeout `8000 ms`), certifica cada fila contra
    `PublicExpenditureSchema.safeParse()` (`ParseAndCertifyFiscalRecords`) y conmuta automáticamente
    a `GetCertifiedBaselineFiscalRecords` (`3` partidas certificadas) si el portal remoto falla o
    retorna vacío.
- `[IMPLEMENTADO]` **Ingesta Presupuestaria XLSX OSC
  (`@floripa-dignidade/financial-ingestion-engine`, `scope:engines`, `type:logic`,
  `platform:node`):**
  - `ExtractWorkbookData`: lee libros Excel con `exceljs`, identifica columnas temporales (`C..N`
    fila `8` en `IdentifyMonthHeaders`), clasifica filas en `TriageContextualRow` (cabeceras con
    `'R$'` $\rightarrow$ `CaptureMonthlyAmounts` omitiendo `R$ 0,00`/`0`; asignaciones con `'✓'`
    $\rightarrow$ `ReportProfessionalContext` con enmascaramiento de iniciales LGPD) y valida contra
    `FinancialIngestionBatchSchema` (`ProjectFinancialRecordSchema`).
  - `PersistFinancialLedgerToCloud`: transforma vía `MapFinancialRecordsToLedger` $\rightarrow$
    `MapProjectFinancialRecordToLedgerRow` y despacha a PostgREST `public.project_financial_ledger`
    (`TransmitFinancialBatch`, timeout `30_000 ms`,
    `Prefer: return=minimal, resolution=merge-duplicates`), alineado con
    `database/02_ecosystem_operational_ledgers.sql`.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Requisitos Biomecánicos y de Accesibilidad del Carrusel Hero (ADR 0035)

1. **Control de Movimiento Obligatorio (WCAG 2.2 SC 2.2.2):** Prohibido el auto-avance sin botón
   visible de pausa/reanudación, pausa automática en `:hover` / `:focus-within` / `visibilitychange`
   y respeto automático a `prefers-reduced-motion: reduce`.
2. **Presupuesto Temporal de Rotación:** Intervalo fijado en `5000 ms` (mínimo normativo
   `>= 4000 ms`, validado por `TransparencyHeroCarouselParametersSchema`).
3. **Contraste AAA (`>= 7:1`) y Reserva Espacial (`CLS = 0`):** Toda diapositiva aplica capa de
   gradiente oscura (`#001E3D` / `#002244`) bajo textos blancos y mantiene altura fija de
   contenedor. La diapositiva inicial prioriza carga LCP (`eager` + `fetchPriority="high"`).
4. **Anuncios WAI-ARIA Sin Saturación:** `aria-live="off"` durante rotación automática y `"polite"`
   únicamente tras interacción manual; los slides ocultos mantienen `aria-hidden="true"` e `inert`.
5. **Ergonomía Táctil (WCAG 2.5.5):** Flechas laterales `>= 48x48 px` y botones/indicadores
   `>= 44x44 px`.

### 3.2. Anatomía Visual Objetivo del Hero Carrusel

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│                                                    [Pausa/Play] [◄] [►] (48x48)  │
│                                                                                  │
│   IMAGEN DE PORTADA (next/image AVIF/WebP desde media-vault S3 o gradiente base) │
│   + Velo de Gradiente Contraste AAA (#001E3D / rgba(0, 34, 68, 0.85))            │
│                                                                                  │
│   [Insignia Estado: VERIFIED_AUDIT]  Fecha ISO • Fuente Documental               │
│   TITULAR H2 EN LEXEND (clamp responsivo, max 3 líneas)                          │
│   Resumen periodístico en Inter (max 3 líneas balanceadas)                       │
│                                                                                  │
│   [Leer dossier completo]          [Auditar en Observatorio]                     │
│                                                                                  │
│                                                [Indicadores: ──  •  •  (44x44)]  │
└──────────────────────────────────────────────────────────────────────────────────┘
```

### 3.3. Reglas de Integridad del Observatorio e Ingesta Fiscal

1. **Privacidad LGPD en Servidor:** Todo documento fiscal (`taxIdentificationNumber`) mostrado en
   `ExpenditureTableRow` se enmascara en Server Component vía `MaskCitizenIdentity`; los nombres de
   profesionales capturados en hojas `.xlsx` se reducen a iniciales en `ReportProfessionalContext`.
2. **Validación Individual _Process-or-Skip_:** Registros corruptos provenientes de APIs municipales
   se descartan individualmente con telemetría `WARNING` sin abortar el dashboard.
3. **Aislamiento de Redirección:** `ValidateObservatoryAccess` permanece fuera de
   `TraceExecutionTime` y `try/catch` en `observatorio/gastos-publicos/page.tsx`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Desalineamientos Visuales y Funcionales en `transparencia/` Frente a ADR
   0035:**
   - **Portadas remotas ausentes:** Ningún ítem de `featuredSlidesCollection` en `transparency.json`
     (`pt-BR`, `es-ES`, `en-US`) define `coverImageUrlLiteral`, renderizando únicamente degradado
     sin `next/image`.
   - **Transición visual simplificada:** `TransparencyHeroCarouselSlide.tsx` aplica solo transición
     `opacity` (`duration-700 ease-in-out`), omitiendo el desplazamiento horizontal GPU
     `translateX(±24px)` con curva `cubic-bezier(0.16, 1, 0.3, 1)` de ADR 0035; fija altura
     `lg:min-h-[580px]` (vs `lg:min-h-[620px]`), y mantiene enlace fijo
     `/observatorio/gastos-publicos` en el botón secundario incluso cuando la noticia apunta a
     `/denuncia`.
   - **Tamaño SRP (`> 150` líneas) y duplicación:** Exceden `150` líneas
     `TransparencyPage.i18n.schema.ts` (`247`), `useTransparencyHeroCarousel.ts` (`234`),
     `SecretariatDeskSection.tsx` (`233`), `transparencia/page.tsx` (`213`),
     `LoadTransparencyPageDictionary.ts` (`197`), `TransparencyHeroCarouselLogic.ts` (`185`),
     `SecretariatFilterTabs.tsx` (`167`) y `TransparencyHeroCarouselSlide.tsx` (`159`);
     `SecretariatDeskSection.tsx` y `TransparencyHeroCarouselSlide.tsx` duplican
     `resolveLocalizedTargetHref`.
2. **`[BRECHA_DETECTADA]` Seguridad, Botón Inactivo y Hardcoding i18n en
   `observatorio/gastos-publicos/`:**
   - `ValidateObservatoryAccess.ts` mantiene bypass RBAC hardcoded
     (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`) sin leer la cookie `__Host-fd_portal_session`.
   - `observatorio/gastos-publicos/page.tsx` no pasa `onExportAction` a `ObservatoryHeader.tsx`
     (botón de exportación sin acción).
   - Persisten textos fijos y métricas hardcoded: `'12/12'` y `'100%'` en
     `ObservatoryMetricsGrid.tsx`; `'Nominal'`/`'Audit Required'` en `AiAuditBadge.tsx`; encabezados
     en portugués e `'Identificador Soberano'` en `ExpenditureTableHeader.tsx`; `'Zenith Engine'`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]` en `ExpenditureTableFooter.tsx`; `'DATA_INDISPONÍVEL'`,
     `localeCompare(..., 'pt-BR')` y `aria-label` en portugués en `ExpenditureTableRow.tsx`; además
     `observatorio/i18n/` usa formato plano `LEGACY_FLAT_FILE` y no está conectado a la
     tabla/métricas.
3. **`[BRECHA_DETECTADA]` Brechas de Contratos y Motores Fiscales (`PublicExpenditure.schema.ts`,
   `data-ingestion-engine`, `financial-ingestion-engine`):**
   - **`PublicExpenditure.schema.ts`:** Conserva `.brand<'SovereignTaxIdentifier'>()`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]` y redefine su propio `TerritorialTechnicalIdentifierSchema`
     (sin `.min(3)` ni exportación en `contracts/src/index.ts`).
   - **`data-ingestion-engine`:** `package.json` declara `@floripa-dignidade/territorial-engine` sin
     importarlo en `src/` (cruce potencial `scope:engines` $\rightarrow$ `scope:modules`);
     `FetchRemoteFiscalRecordsAction.ts` envía `X-Correlation-Identifier` en lugar de
     `X-Floripa-Correlation-ID`.
   - **`financial-ingestion-engine`:** `TransmitFinancialBatch.ts` (`185` líneas) omite
     `?on_conflict=organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal`
     en la URL PostgREST; `PersistFinancialLedgerToCloud.ts` invoca
     `@deprecated ValidateEnvironmentAduana()` y duplica la señal
     `FINANCIAL_INGESTION.LOGS.SYNC_SUCCESS` emitida por `TransmitFinancialBatch.ts` (claves crudas
     sin carpeta `i18n/`); `BrazilianCurrencyParserSchema` elimina `.` antes de cambiar `,`
     $\rightarrow$ `.` (correcto para BRL `"R$ 3.466,75"`, pero multiplicaría x100 entradas con
     punto decimal como `"1500.50"`); `ProjectFinancialRecordSchema` fija valores default de una
     única organización/proyecto; `ExtractWorkbookData.ts` (`191` líneas) conserva
     `finalSovereignBatchSnapshot`; y varios archivos mantienen `Aduana`, `Zenith`, `Swarm`,
     `Sovereign`, `Neural Sentinel` y `sangre digital` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm weaver:build
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts,@floripa-dignidade/data-ingestion-engine,@floripa-dignidade/financial-ingestion-engine,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm build:portal
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Correcciones de Seguridad, i18n y Exportación en Observatorio (Corto Plazo):**
   - Conectar `ValidateObservatoryAccess.ts` con `VerifyPortalSessionToken`
     (`__Host-fd_portal_session`), implementar descarga CSV/JSON en `ObservatoryHeader`
     (`onExportAction`), migrar `observatorio/i18n/` a `FOLDER_PER_LOCALE` eliminando los textos y
     métricas fijas (`'12/12'`, `'Zenith Engine'`, `'Identificador Soberano'`) en todos los
     componentes de tabla y métricas.
2. **Alineación de Ingesta Fiscal y Contratos (`PublicExpenditure` / `financial-ingestion-engine`,
   Corto Plazo):**
   - Añadir
     `?on_conflict=organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal`
     en `TransmitFinancialBatch.ts`, reemplazar `ValidateEnvironmentAduana()` por
     `ValidateEnvironmentContract()` en `PersistFinancialLedgerToCloud.ts`, eliminar la señal
     duplicada `SYNC_SUCCESS`, parametrizar `organizationNameLiteral`/`projectNameLiteral` en
     `ExtractWorkbookData`, y retirar `@floripa-dignidade/territorial-engine` de
     `data-ingestion-engine/package.json`.
   - Reutilizar `TerritorialTechnicalIdentifierSchema` de `IdentityIdentifiers.schema.ts` en
     `PublicExpenditure.schema.ts` y planificar la migración de `SovereignTaxIdentifier`.
3. **Nivelación Visual ADR 0035 y Conexión Editorial en Transparencia (Mediano Plazo):**
   - Incorporar transición GPU `translateX(±24px)` (`cubic-bezier(0.16, 1, 0.3, 1)`) en
     `TransparencyHeroCarouselSlide.tsx` (suprimida bajo `prefers-reduced-motion`), asociar
     fotografías reales WebP/AVIF desde `media-vault` en `transparency.json`/CMS, unificar
     `resolveLocalizedTargetHref`, y atomizar los archivos > `150` líneas.
