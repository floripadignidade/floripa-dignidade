# 01. ARQUITECTURA EDITORIAL DE BLOG DE NOTICIAS, CMS Y PORTAL CIUDADANO

**Código:** ADR 0034 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL (`[PARCIAL]` en portal/CMS base ·
`[PROYECTADO]` en integración editorial dinámica)  
**Ámbito de Aplicación:** `apps/content-manager-system`, `apps/floripa-dignidade`
(`/[locale]/prensa`, `/[locale]/transparencia`, `next.config.js`), `@floripa-dignidade/contracts`,
`@floripa-dignidade/environment-validator`, `@floripa-dignidade/search-engine`,
`@floripa-dignidade/reputation-engine`, `@floripa-dignidade/telemetry`  
**Normas de Referencia:** ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Confiabilidad y
Rendimiento), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), W3C WCAG 2.2 Nivel AAA, BCP 47 (RFC
5646), Schema.org (`NewsArticle`).  
**Última Evidencia Auditada:** `2026-11-22` (`apps/floripa-dignidade/src/app/[locale]/prensa/*` [10
archivos], `apps/floripa-dignidade/src/app/[locale]/transparencia/*` [22],
`apps/floripa-dignidade/next.config.js`, `apps/content-manager-system/src/*` [33],
`libs/engines/search-engine/src/*` [15], `libs/modules/reputation-engine/src/*` [17],
`libs/contracts/src/index.ts`, `database/*.sql`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar establece la arquitectura de extremo a extremo para la creación editorial, custodia
multimedia, publicación multilingüe, sincronización segura entre aplicaciones y renderizado de alto
rendimiento de las noticias institucionales (`/[locale]/prensa`, `/[locale]/prensa/[slug]` y
secciones derivadas en `/[locale]/transparencia`) originadas en el **Content Manager System**
(`apps/content-manager-system`) hacia el **Portal Ciudadano** (`apps/floripa-dignidade`).

Dado que ambas aplicaciones Next.js `~16.1.7` se despliegan como proyectos independientes en Vercel
(ADR 0031 / ADR 0032), este documento distingue con precisión **las capacidades ya implementadas con
contenido estático localizado y custodia S3 (`[IMPLEMENTADO]` / `[PARCIAL]`)** frente a las
**colecciones editoriales, contratos compartidos, webhooks de revalidación y rutas dinámicas
pendientes de construcción (`[PROYECTADO]`)**.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Capacidades Editoriales Base Activas en Código

- `[IMPLEMENTADO]` **Bóveda Multimedia y Editor en el CMS (`apps/content-manager-system`):**
  - `MediaVault.collection.ts` (`media-vault/` + `CloudStoragePlugin.ts` + `sharp`): almacena
    activos en Supabase Storage S3 generando variantes `thumbnail` (WebP `400x300`), `standard_card`
    (WebP `800x500`) y `forensic_high_definition` (AVIF `1920`), con validación WCAG de
    `alternativeTextLiteral` y hooks forenses sin PII.
  - `LexicalEditorSovereign.ts` (`[DEUDA_NOMENCLATURA_PARA_PURGA]`), `Organizations.collection.ts`
    (gobernanza multi-tenant) y `CitizenUsers.collection.ts` (RBAC de operadores).
- `[IMPLEMENTADO]` **Sala de Prensa Estática Localizada
  (`apps/floripa-dignidade/src/app/[locale]/prensa/`):**
  - `page.tsx`, `PrensaBriefingsGrid.tsx`, `PrensaEditorialKitBanner.tsx`,
    `PrensaPage.i18n.schema.ts`, `i18n/{pt-BR,es-ES,en-US}/press.json`,
    `LoadPrensaPageDictionary.ts`, `PrensaPageFallbackDictionaries.ts` y
    `BuildPrensaPageMetadata.ts` (metadatos SEO + `hreflang` dinámico).
  - Renderiza `3` comunicados curados estáticamente desde `press.json` (`briefingsCollection`)
    enlazados a `/observatorio/gastos-publicos`, `/transparencia` y `/denuncia`, sin consultar
    Payload CMS.
- `[IMPLEMENTADO]` **Periódico Cívico Estático
  (`apps/floripa-dignidade/src/app/[locale]/transparencia/`):**
  - `TransparencyPage.i18n.schema.ts` ya define campos preparatorios opcionales (`slugLiteral`,
    `coverImageUrlLiteral` validado HTTPS/interno y `coverImageAltLiteral`), operando actualmente
    con datos curados de `3` secretarías (`SOCIAL_ASSISTANCE`, `PUBLIC_HEALTH`,
    `INFRASTRUCTURE_SANITATION`).
- `[IMPLEMENTADO]` **Lista Blanca de Imágenes Remotas en el Portal
  (`apps/floripa-dignidade/next.config.js`):**
  - Configura `images.formats: ['image/avif', 'image/webp']` y `remotePatterns` HTTPS estrictos para
    `*.supabase.co`, `*.storage.supabase.co`, `*.vercel.app/api/media-vault/**` y las URLs de
    entorno (`SUPABASE_URL`, `S3_ENDPOINT`, `CMS_PUBLIC_BASE_URL`, `NEXT_PUBLIC_CMS_URL`,
    `PAYLOAD_PUBLIC_SERVER_URL`).
- `[PARCIAL]` **Soporte de Categorías Editoriales en Descubrimiento y Veracidad (`search-engine` +
  `reputation-engine`):**
  - `@floripa-dignidade/search-engine` declara `'NEWS_ARTICLE'` en `SearchEntityCategorySchema`, y
    `@floripa-dignidade/reputation-engine` declara `'NEWS_ARTICLE_CONTENT'` en
    `EvaluatedEntityTypeSchema`; ambos carecen aún de índices alimentados desde el CMS o rutas
    `/api/search` conectadas.

### 2.2. Tubería Editorial Dinámica CMS $\rightarrow$ Portal (`[PROYECTADO]`)

- `[PROYECTADO]` **Colecciones Editoriales en
  `apps/content-manager-system/src/collections/editorial/` y DDL SQL:**
  - No existen todavía `MunicipalSecretariats.collection.ts` (`municipal-secretariats`) ni
    `NewsArticles.collection.ts` (`news-articles`), ni sus tablas SQL correspondientes en
    `database/`.
- `[PROYECTADO]` **Contratos Editoriales SSOT en `@floripa-dignidade/contracts`:**
  - No existen aún `NewsArticleSummarySchema` ni `MunicipalSecretariatSummarySchema` en
    `libs/contracts/src/index.ts`.
- `[PROYECTADO]` **Sincronización, Revalidación y Rutas Individuales de Noticias:**
  - No existen todavía el adaptador REST del CMS en el Portal (`AbortSignal.timeout(5000)`,
    `next: { revalidate: 60, tags: [...] }`), el webhook `POST /api/cms/revalidate`
    (`timingSafeEqual` + `revalidateTag`), la ruta dinámica `/[locale]/prensa/[slug]`, el JSON-LD
    `NewsArticle` ni la generación dinámica de `opengraph-image`.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Aislamiento Total de Sesiones y Credenciales Administrativas:**
   - El Portal Ciudadano jamás leerá `__Host-fd_cms-token` ni importará credenciales de
     administrador de Payload. Toda consulta editorial futura desde el Portal hacia el CMS operará
     mediante endpoints públicos de solo lectura restringidos a registros en estado `PUBLISHED`.
2. **Validación Zod Obligatoria en Frontera Externa:**
   - Ninguna respuesta JSON proveniente de Payload CMS podrá renderizarse directamente en React ni
     inyectarse en `next/image`. Todo registro deberá superar `.safeParse()` contra su contrato en
     `@floripa-dignidade/contracts`; los ítems malformados se descartarán individualmente emitiendo
     `EmitTelemetrySignal` (`WARNING`).
3. **Imágenes Remotas Seguras y Accesibilidad WCAG (`media-vault`):**
   - Toda fotografía de portada exige `alternativeTextLiteral` descriptivo; en el Portal se servirá
     mediante `next/image` (AVIF/WebP), `sizes` responsivos y contenedor con relación de aspecto
     fija (`CLS = 0`), autorizando orígenes únicamente por HTTPS en `images.remotePatterns`.
4. **Privacidad LGPD en Autorías y Metadatos Públicos:**
   - Los artículos públicos jamás exponen `email`, CPF ni identificadores privados del operador
     creador; la autoría pública muestra exclusivamente un alias institucional
     (`publicAuthorAliasLiteral`).
5. **Disponibilidad Continua (_Fail-Soft_):**
   - Si la URL del CMS no está configurada o el servicio falla/expira en red, `/[locale]/prensa` y
     `/[locale]/transparencia` deben degradar hacia sus diccionarios localizados y respaldos en
     memoria (`ResolvePrensaPageInMemoryFallback` / `ResolveTransparencyPageInMemoryFallback`) sin
     emitir HTTP `500` ni romper `next build`.

### 3.1. Especificación Objetivo para las Colecciones y Contratos Proyectados (`[PROYECTADO]`)

Al implementar la tubería editorial dinámica (ADR 0034):

- **`apps/content-manager-system/src/collections/editorial/`** seguirá el patrón atómico de `4`
  archivos (`AccessPolicy`, `Fields`, `ForensicHooks`, `.collection.ts`):
  1. `municipal-secretariats`: `secretariatIdentifier`, `slugLiteral`, campos localizados (`pt`,
     `es`, `en`) `secretariatNameLiteral`, `executiveSummaryLiteral`, `keyFocusAreaLiteral`,
     `displayOrderNumeric` y `operationalStatusLiteral` (`ACTIVE | ARCHIVED`; lectura pública
     filtrada a `ACTIVE`).
  2. `news-articles`: `slugLiteral`, `editorialChannelLiteral`
     (`PRESS_BLOG | TRANSPARENCY_GAZETTE | BOTH`), `isFeaturedInHeroCarouselBoolean`,
     `carouselPriorityNumeric`, relación hacia `municipal-secretariats` y `media-vault`, campos
     localizados `headlineLiteral`, `summaryLiteral` (`<= 280` chars) y `articleRichContent`
     (Lexical), `verificationStatusLiteral` (`VERIFIED_AUDIT | MONITORING_ACTIVE | CRITICAL_ALERT`),
     `sourceReferenceLiteral`, `targetObservatoryPathLiteral` (`/observatorio/gastos-publicos` o
     `/denuncia`), `publicationStatusLiteral` (`DRAFT | PUBLISHED | ARCHIVED`; lectura pública
     restringida a `PUBLISHED`), `publishedAtTimestampISO`, `publicAuthorAliasLiteral` y
     `organizationOwnerIdentifier`.
- **Sincronización y SEO (`[PROYECTADO]`):** Consultas RSC con `AbortSignal.timeout(5000)`, mapeo
  BCP 47 (`pt-BR`, `es-ES`, `en-US` $\rightarrow$ `pt`, `es`, `en`) mediante
  `SUPPORTED_LOCALES_REGISTRY`, caché
  `next: { revalidate: 60, tags: ['cms-news-articles', 'cms-secretariats'] }`, webhook
  `POST /api/cms/revalidate` validado en tiempo constante (`timingSafeEqual`), y páginas
  `/[locale]/prensa/[slug]` con JSON-LD `NewsArticle` (`inLanguage` BCP 47), `hreflang` y
  `opengraph-image`.

### 3.2. Matriz de Compatibilidad y Mitigación de Regresiones

| Escenario                                    | Riesgo Técnico                           | Mitigación Obligatoria                                                                                                                                                                   |
| :------------------------------------------- | :--------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CMS sin URL configurada o en mantenimiento   | Fallo en build o HTTP `500` en el Portal | Respaldo automático en diccionario local/memoria (`ResolvePrensaPageInMemoryFallback` / `ResolveTransparencyPageInMemoryFallback`) y señal `WARNING` en telemetría.                      |
| `next build` ejecutando `fetch` externo      | Timeout o fallo de compilación estática  | Usar `dynamic = 'force-dynamic'` o fallback resiliente en `generateStaticParams` cuando no exista `CMS_PUBLIC_BASE_URL` (actualmente `prensa/page.tsx` opera estático sobre JSON local). |
| URL de imagen S3 rechazada por Next.js       | Error de optimización en `/_next/image`  | Mantener `images.remotePatterns` HTTPS en `apps/floripa-dignidade/next.config.js` para CMS y Supabase Storage.                                                                           |
| Fuga de borradores no publicados (`DRAFT`)   | Exposición prematura de investigaciones  | Política `read` en la futura `NewsArticlesAccessPolicy` bloqueando `DRAFT`/`ARCHIVED` para peticiones no autenticadas.                                                                   |
| Exposición de correo del operador/periodista | Infracción de privacidad bajo LGPD       | Uso exclusivo de `publicAuthorAliasLiteral` y exclusión explícita de campos PII en respuestas públicas y hooks.                                                                          |

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Pipeline Editorial CMS $\leftrightarrow$ Portal No Implementado:**
   - `/[locale]/prensa` y `/[locale]/transparencia` consumen diccionarios JSON estáticos
     (`press.json`, `transparency.json`); no existen colecciones editoriales en
     `apps/content-manager-system`, tablas DDL editoriales en `database/`,
     `NewsArticleSummarySchema` / `MunicipalSecretariatSummarySchema` en `libs/contracts`,
     `POST /api/cms/revalidate`, ni rutas `/[locale]/prensa/[slug]`.
2. **`[BRECHA_DETECTADA]` Permisos Abiertos y Orígenes de Imagen en `apps/content-manager-system`:**
   - `MediaVaultAccessPolicy.ts` y `OrganizationsAccessPolicy.ts` mantienen `read: () => true` sin
     filtrado público; `apps/content-manager-system/next.config.js` autoriza `images.remotePatterns`
     con `hostname: '**'`; y `LexicalEditorSovereign.ts` conserva el sufijo `*Sovereign*`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
3. **`[BRECHA_DETECTADA]` Desfase Weaver, Duplicación y SRP en `/[locale]/prensa`:**
   - `apps/floripa-dignidade/src/app/[locale]/prensa/i18n/` aún no aparece compilado en
     `reports/internationalization-audit-report.json` ni
     `apps/floripa-dignidade/src/app/i18n/dictionaries/*.json`.
   - `LoadPrensaPageDictionary.ts` (`197` líneas) y `prensa/page.tsx` (`163` líneas) superan `150`
     líneas y replican la lógica de cascada de `LoadTransparencyPageDictionary.ts` (`197`); además
     `PrensaBriefingsGrid.tsx` duplica `resolveLocalizedPathnameLiteral` junto a
     `TransparencyHeroCarouselSlide.tsx` y `SecretariatDeskSection.tsx`.
4. **`[BRECHA_DETECTADA]` Fallos de Integración en Consumidores Editoriales (`reputation-engine` y
   `search-engine`):**
   - **`reputation-engine`:** `AnalyzeEvaluationVeracity.ts` (`166` líneas) lee
     `rawInferenceResponseSnapshot.metadata['veracityAuditOutput']`, clave que `BrainOrchestrator` y
     los drivers de `health-analysis` nunca emiten (causando que toda evaluación de
     `'NEWS_ARTICLE_CONTENT'` caiga en `FLAG_FOR_REVIEW`), y reporta `ValidationException` por
     duplicado cuando falla entrada; `PublicEvaluationSubmissionResultSchema` no se exporta en
     `src/index.ts`; `qualitativeCommentaryLiteral` obligatorio vuelve inalcanzable la rama
     `undefined` de `ExecuteVeracityAuditStep`; `ProcessPublicEvaluationSubmission` y
     `ValidatePublicEvaluationAduana` emiten claves literales crudas (`'REPUTATION.LOGS.*'`) en
     `messageContentLiteral`; y persiste `ValidatePublicEvaluationAduana.ts`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]` + comentarios con `Neural Sentinel`, `Zenith`, `Sovereign`,
     `búnker` y `flujo sanguíneo`.
   - **`search-engine`:** `ExecuteTechnicalFuzzySearch.ts` (`187` líneas) supera `150` líneas;
     `FilterSearchIndexByAuthority` genera `CorrelationIdentifier` aislado;
     `ValidateSearchRequestInput` omite `maximumResultsLimitQuantity`;
     `discoveryRelevanceWeightScore` no pondera el ranking; `package.json` declara `1.1.0` vs
     `'1.3.0'` en `src/index.ts`; y `SearchEngine.schema.ts` conserva
     `LegacySearchAuthorityRoleAliasSchema` (`INFRASTRUCTURE_SOVEREIGN_AUDITOR`,
     `CITIZEN_ANONYMOUS`) + terminología heredada en `index.ts`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm weaver:build
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts,@floripa-dignidade/search-engine,@floripa-dignidade/reputation-engine,@floripa-dignidade/content-manager-system,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm build:cms
pnpm build:portal
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Higiene Inmediata y Reparación de Motores Existentes (Corto Plazo):**
   - Ejecutar `pnpm weaver:build` para compilar `apps/floripa-dignidade/prensa` dentro de
     `dictionaries/*.json` y `reports/internationalization-audit-report.json`, y extraer un helper
     compartido para `resolveLocalizedPathnameLiteral`.
   - Corregir en `reputation-engine` el parseo JSON estructurado desde `observation` de
     `BrainOrchestrator` (reemplazando `metadata['veracityAuditOutput']`), exportar
     `PublicEvaluationSubmissionResultSchema` en `src/index.ts`, resolver mensajes legibles en
     telemetría y purgar `ValidatePublicEvaluationAduana` y metáforas.
   - Propagar `correlationIdentifier` en `FilterSearchIndexByAuthority`, validar
     `maximumResultsLimitQuantity` en `ValidateSearchRequestInput` y conectar
     `discoveryRelevanceWeightScore` en `search-engine`.
2. **Implementación de Colecciones Editoriales y Contratos SSOT (Mediano Plazo — ADR 0034):**
   - Crear `NewsArticleSummarySchema` y `MunicipalSecretariatSummarySchema` en
     `libs/contracts/src/lib/` y añadir `MunicipalSecretariats` + `NewsArticles` en
     `apps/content-manager-system/src/collections/editorial/` junto a su migración SQL `04_*` en
     `database/`.
   - Endurecer `MediaVaultAccessPolicy` y `images.remotePatterns` del CMS antes de exponer endpoints
     públicos REST de lectura editorial.
3. **Sincronización ISR, Webhook de Revalidación y `/[locale]/prensa/[slug]` (Mediano/Largo
   Plazo):**
   - Implementar el adaptador REST del Portal con respaldo _Fail-Soft_ hacia `press.json` /
     `transparency.json`, el webhook `POST /api/cms/revalidate` (`timingSafeEqual` +
     `revalidateTag`), la ruta dinámica `/[locale]/prensa/[slug]` con JSON-LD `NewsArticle` /
     `opengraph-image`, y el endpoint `/api/search` alimentado por las publicaciones del CMS.
