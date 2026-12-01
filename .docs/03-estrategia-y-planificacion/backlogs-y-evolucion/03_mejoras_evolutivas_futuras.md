# 03. CATÁLOGO EVOLUTIVO DE MEJORAS FUTURAS Y FILTRO ANTI-SOBREINGENIERÍA

**Código:** FD-EST-EVOL-03 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** Todo el monorepo `floripa-dignidade` (`libs/core/telemetry`,
`libs/shared/ui-foundry`, `libs/shared/utility`, `libs/engines/*`, `libs/tools`,
`apps/floripa-dignidade`, `apps/content-manager-system`, `tests/`)  
**Normas de Referencia:** ISO/IEC 25010 (Mantenibilidad, Rendimiento, Usabilidad y Seguridad),
ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), W3C WCAG 2.2
AAA, Core Web Vitals (`LCP <= 1.2 s`, `INP <= 200 ms`, `CLS = 0`).  
**Última Evidencia Auditada:** `2026-11-22`
(`libs/core/telemetry/src/lib/logic/atomic/EncryptTelemetryMetadataSnapshot.ts`,
`libs/shared/ui-foundry/src/lib/atoms/GlobalBrandLogo.tsx`,
`apps/floripa-dignidade/src/app/[locale]/components/FeatureActionCard.tsx`,
`apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryHeader.tsx`,
`apps/floripa-dignidade/src/app/[locale]/transparencia/components/SecretariatDeskSection.tsx`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar consolida el mapa evolutivo de mediano y largo plazo del ecosistema **Floripa
Dignidade**, aplicando un **Filtro Estricto Anti-Sobreingeniería (`P0`–`P3`)**.

Su objetivo es doble:

1. Depurar el documento previo de mejoras futuras (retirando metáforas informales heredadas y notas
   ya resueltas en código como la provisión de `00_migration_master_schema.sql`, la creación de
   `/api/analytics/events` y el literal único `'Acessar'` en `SecretariatDeskSection.tsx`).
2. Ordenar las evoluciones técnicas por **retorno real en seguridad, mantenibilidad y experiencia
   ciudadana**, evitando introducir abstracciones pesadas o motores experimentales mientras existan
   mejoras arquitectónicas de alto impacto pendientes.

---

## 2. Mapa Real de Implementación (Estado Verificado de Ítems Evolutivos)

- `[IMPLEMENTADO]` **Resolución Parcial de Notas Históricas:**
  - `POST /api/analytics/events` y `database/00_migration_master_schema.sql` ya operan en código y
    SQL.
  - `SecretariatDeskSection.tsx` ya resuelve `articleAccessLabelLiteral` con respaldo trilingüe
    (`pt: 'Acessar'`, `es: 'Acceder'`, `en: 'Access'`), aunque conserva `233` líneas y replica
    `resolveLocalizedTargetHref`.
- `[BRECHA_DETECTADA]` **Patrones Pendientes de Optimización Verificados en Código:**
  - **`.parse()` en Render de React:** `GlobalBrandLogo.tsx` (`153` líneas), `FeatureActionCard.tsx`
    (`99` líneas) y `ObservatoryHeader.tsx` (`89` líneas) ejecutan `Schema.parse(props)` dentro de
    cada ciclo de renderizado cliente (junto a `GlobalSearchWidget`, `MobileNavigationDrawer`,
    `MobileNavigationLinkList` y `NewsletterSubscriptionForm`).
  - **`EncryptTelemetryMetadataSnapshot.ts`:** Depende de `SUPABASE_SERVICE_ROLE_KEY` (indisponible
    en navegador/Web Worker) y deriva la clave AES-GCM mediante `.substring(0, 32).padEnd(32, '0')`
    sin KDF formal, además de conservar comentarios heredados `OEDP-V17.0` / `SANEADO Zenith` /
    `Alias Soberano` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
  - **Factorías Ergonométricas y DRY Pendientes:** Aún no existen
    `CreateTelemetrySignalEmitter(moduleIdentifierLiteral)` en `@floripa-dignidade/telemetry` ni
    `LoadResilientPageDictionary<T>` en `apps/floripa-dignidade`.
- `[PROYECTADO]` **Motor de Texto en Canvas (`visual-text-engine`):** No existe en `libs/engines/`;
  queda clasificado como mejora diferida (`P3`) sujeta a evidencia real de cuello de botella en
  profiling móvil.

---

## 3. Reglas de Inviolabilidad y Matriz de Priorización (`P0`–`P3`)

Toda propuesta evolutiva debe superar esta regla de gobernanza antes de abrirse un workspace o
abstracción nueva:

1. **Prioridad `P0` / `P1` (Seguridad, Contratos, Ergonomía DRY sin Sobreingeniería):** Se ejecuta
   primero toda mejora que elimine fallos en runtime, brechas LGPD/RBAC o duplicación masiva con
   código simple y tipado.
2. **Prioridad `P2` (Capacidades de Plataforma Planificadas):** Se implementan incrementalmente una
   vez estabilizados los flujos base (`ADR 0034` Editorial CMS, `ADR 0026` TanStack Query, `gov.br`
   OIDC, `tests/` cobertura).
3. **Prioridad `P3` (Diferido / Condicional a Profiling):** Ninguna tecnología experimental (como
   reemplazar texto CSS nativo por Canvas en `visual-text-engine`) se inicia si CSS + React Server
   Components + fuentes locales ya sostienen `LCP <= 1.2 s`, `INP <= 200 ms` y `CLS = 0`.

---

## 4. Catálogo Evolutivo Consolidado (Sin Sobreingeniería)

### 4.1. Evoluciones Técnicas de Alto Retorno (`P1` — Corto Plazo)

1. **Constructor Tipado `CreateTelemetrySignalEmitter(moduleIdentifierLiteral)`
   (`@floripa-dignidade/telemetry`):**
   - _Problema:_ Varios aparatos deben repetir `occurrenceTimestampISO: new Date().toISOString()` y
     `moduleIdentifierLiteral` en cada llamada a `EmitTelemetrySignal`.
   - _Solución simple:_ Exponer un _helper_ ligero que reciba
     `Omit<ITelemetrySignal, 'occurrenceTimestampISO' | 'moduleIdentifierLiteral'>` e inyecte ambos
     campos automáticamente validando en compilación (`pnpm typecheck`), manteniendo compatibilidad
     con `EmitTelemetrySignal`.
2. **Factoría Única `LoadResilientPageDictionary<T>` y Helper de Rutas (`apps/floripa-dignidade`):**
   - _Problema:_ `8+` rutas localizadas replican la misma cascada de `5` niveles y
     `resolveLocalizedTargetHref` (`SecretariatDeskSection.tsx`,
     `TransparencyHeroCarouselSlide.tsx`, `PrensaBriefingsGrid.tsx`, `DenunciaChannelsGrid.tsx`).
   - _Solución simple:_ Consolidar en un átomo genérico con lambdas estáticamente analizables por
     Turbopack y extraer un helper puro `ResolveLocalizedRouteHref`.
3. **Optimización de Validación Zod en Componentes React (`ui-foundry` + Portal):**
   - _Problema:_ Ejecutar `Schema.parse(props)` en cada render de `GlobalBrandLogo.tsx`,
     `FeatureActionCard.tsx`, `ObservatoryHeader.tsx` y componentes hermanos añade sobrecarga
     innecesaria en el hilo principal.
   - _Solución simple:_ Reservar `.safeParse()` para fronteras externas (API, CMS, `localStorage`,
     URL searchParams) y evaluar props en React únicamente en desarrollo o dentro de `useMemo`
     cuando sea indispensable.
4. **Higiene de Cifrado Cliente y Retención en Telemetría (`@floripa-dignidade/telemetry`):**
   - _Solución:_ Desactivar `PERFORM_METADATA_ENCRYPTION` en el Worker navegador o derivar clave
     efímera con `HKDF` solo en servidor, y definir política de retención/purga programada sobre
     `public.system_telemetry_logs`.
5. **Runbook Operativo Mínimo, CSP Gradual y Smoke Check HTTP:**
   - _Solución:_ Añadir `Content-Security-Policy-Report-Only` en `GlobalSecurityHeaders.json` antes
     de activar bloqueo estricto, documentar rotación de `PAYLOAD_SECRET` /
     `SUPABASE_SERVICE_ROLE_KEY` / `WHATSAPP_APP_SECRET`, y añadir un script Node ligero de smoke
     check post-deploy en `scripts/`.

### 4.2. Evoluciones de Plataforma (`P2` — Mediano / Largo Plazo)

1. **Tubería Editorial Dinámica CMS $\leftrightarrow$ Portal (`ADR 0034` / `ADR 0035`):**
   Colecciones `municipal-secretariats` y `news-articles`, webhook `POST /api/cms/revalidate`,
   `/[locale]/prensa/[slug]` y carrusel con portadas `media-vault` S3 + transición `translateX`.
2. **Identidad Ciudadana Real (`gov.br` OIDC) y Denuncia Cifrada Directa:** Conectar
   `ValidateObservatoryAccess.ts` a `__Host-fd_portal_session`, integrar `gov.br` `Prata`/`Ouro` y
   habilitar envío directo de evidencias en `/[locale]/denuncia` hacia `PersistMultimediaEvidence`
   (URLs firmadas para documentos privados).
3. **Sincronización Reactiva TanStack Query (`ADR 0026`) + Slices de Borradores (`ADR 0025`):**
   Habilitar `QueryClientProvider` en el Observatorio y `createPreferencesSlice` /
   `createSessionSlice` en `@floripa-dignidade/shared-state-store`.
4. **Expansión Multi-Municipio, IBGE Censitario y Redes Sociales:** Parametrización por código IBGE
   en `data-ingestion-engine`, sectores censitarios/CEP en `territorial-engine`, Edge Function
   `deliver-push-signal`, `social-media` (`facebook`, `instagram`, `threads`) y ampliación de
   `@floripa-dignidade/qa-mirror` hacia el `80%` global.
5. **Compilador Weaver Next-Gen (`libs/tools`):** Validación automática opcional de
   `*.i18n.schema.ts` en `pnpm weaver:build`, división de diccionarios por ruta y generación de
   `.d.ts` para autocompletado de claves.

### 4.3. Mejora Diferida Sujeta a Profiling (`P3` — Motor de Texto de Alta Fidelidad en Canvas)

- **Ubicación proyectada:** `libs/engines/visual-text-engine` _(inexistente actualmente; no iniciar
  hasta completar `P0`–`P2` y demostrar mediante profiling real en dispositivos 3G/4G que CSS nativo
  incumple `INP <= 200 ms`)_.
- **Alcance técnico (nomenclatura nivelada ISO/IEC 11179):**
  - **Módulo especializado (`scope:engines`, `type:logic`, `platform:web`):** Medición tipográfica
    en Canvas Web API sin librerías externas pesadas y contrato `TextLayoutConstraintsSchema` (`Zod`
    `.readonly()`).
  - **Capa Espejo Accesible (`WCAG 2.2` / SEO):** Renderizado híbrido con contenedor
    `visually-hidden` en el DOM semántico sincronizado para lectores de pantalla
    (`VoiceOver`/`TalkBack`) e indexación de buscadores.
  - **Carga perezosa y observabilidad:** `dynamic import` exclusivo en visualizaciones complejas del
    Observatorio/Mapas de Calor (prohibido en Frontpage inicial), precarga de glifos y medición de
    FPS / ahorro de _reflow_ vía `EmitTelemetrySignal`.
  - **Casos de uso y criterios:** `ImpactNarrativeCard.tsx`, `ForensicInfographic.tsx`,
    `InstitutionalReportGenerator.tsx`, complejidad ciclomática `<= 10`, `100%` equivalente textual
    seleccionable y latencia objetivo `< 0.1 ms` por lote de `500` bloques.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm format:write
pnpm format:check
pnpm exec nx affected -t lint typecheck --parallel=1
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Revisión Trimestral del Filtro `P0`–`P3` (Corto Plazo):** Evaluar cada ítem al cierre de las
   olas `OLA 1`–`OLA 3` en `.docs/04-registro-historico/BITACORA.md`, promoviendo únicamente
   iniciativas respaldadas por métricas reales de telemetría SRE o requerimientos institucionales
   MROSC/`gov.br`.
2. **Saneamiento Puntual de los Archivos Auditados en Este Turno (Corto Plazo):** Limpiar los
   comentarios `Zenith` / `Sovereign` / `Neural Sentinel` / `Aduana` en
   `EncryptTelemetryMetadataSnapshot.ts` y `GlobalBrandLogo.tsx`, migrar `GlobalBrandLogo` a
   `ResolveLocalizedNavigationPath`, extraer `resolveLocalizedTargetHref` de
   `SecretariatDeskSection.tsx` (atomizándola por debajo de `150` líneas) y retirar `.parse()` en
   cada render de los `3` componentes verificados.
