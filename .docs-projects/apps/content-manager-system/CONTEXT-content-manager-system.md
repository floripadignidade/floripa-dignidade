# CONTEXT-content-manager-system — Portal Administrativo y Payload CMS (`apps/content-manager-system`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `apps/content-manager-system`
- **Archivo conceptual:**
  `.docs-projects/apps/content-manager-system/CONTEXT-content-manager-system.md`
- **Paquete:** `@floripa-dignidade/content-manager-system` (`v1.2.1` en `package.json`,
  `private: true`, `type: "module"`)
- **Tags Nx:** `scope:app`, `type:app`, `platform:node`
- **Stack:** Payload CMS `^3.84.1` + Next.js `~16.1.7` (App Router, Vercel `gru1` `vercel.json`),
  React `^19.0.0`, `@payloadcms/db-postgres`, `@payloadcms/storage-s3`,
  `@payloadcms/richtext-lexical`, `sharp` (`^0.34.5`), `lucide-react`, `zod`.
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/content-manager-system`
    (`tsc -p apps/content-manager-system/tsconfig.app.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/content-manager-system` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/content-manager-system` (`@nx/next:build` $\rightarrow$
    `dist/apps/content-manager-system`)
  - `pnpm vercel:build:cms` · `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (PostgreSQL TLS +
  S3), ADR 0029 (Branding institucional), ADR 0031
  (`01_autenticacion_sesiones_y_gobernanza_cms.md`), ADR 0032
  (`02_aislamiento_cookies_y_dominios_seguridad.md`), ADR 0034
  (`01_arquitectura_editorial_blog_cms_y_portal.md`), ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001,
  LGPD (Lei 13.709/2018), RFC 6265bis, W3C WCAG 2.2 AAA.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer el panel administrativo institucional y el motor headless de
  gestión de contenidos (CMS) del ecosistema Floripa Dignidade, gobernando entidades multi-tenant
  (`organizations`), identidades/operadores con RBAC (`citizen-users`) y custodia multimedia S3
  (`media-vault`), con puerta de acceso Fail-Closed en `/` mediante verificación server-side de
  cookie `HttpOnly` (`__Host-fd_cms-token`).
- **Lo que SÍ hace:**
  - Implementa arquitectura dual aislada en App Router:
    - `(app)/`: Raíz `/` (`force-dynamic`) con puerta Fail-Closed (`CmsRestrictedAccessGate`),
      bienvenida a operadores verificados (`CmsAuthenticatedDashboard` con URL del Portal
      parametrizada por entorno), botón de cierre de sesión (`CmsLogoutButton` vía
      `POST /api/citizen-users/logout` con `credentials: 'include'`) y `LearningMaterialsSection`
      estilizado con CSS nativo WCAG 2.2 AAA (`global.css`).
    - `(payload)/`: Panel `/admin/[[...segments]]` (`RootPage`), handlers REST `/api/[...payload]`,
      GraphQL `/api/graphql` (`POST`) y `RootLayout` oficial de Payload.
  - Aplica endurecimiento HTTP completo en `next.config.js`: `poweredByHeader: false`,
    `GlobalSecurityHeaders.json` sobre `/(.*)` y lista blanca HTTPS estricta en
    `images.remotePatterns` (`*.supabase.co`, `*.storage.supabase.co`,
    `*.vercel.app/api/media-vault/**` y hosts HTTPS de entorno).
  - Conecta a Supabase PostgreSQL (`PostgresDatabaseAdapter` + `PostgresConnectionHelpers`) con
    normalización SSL, `SUPABASE_DB_ROOT_CERT_PEM`, `max: 10`, `push: false` estricto y exclusión de
    `11` tablas operacionales (`tablesFilter`).
  - Conecta a Supabase Storage S3 (`CreateCloudStoragePlugin`) para `media-vault` generando
    variantes WebP/AVIF con `sharp`.
  - Aplica políticas Fail-Closed en las `3` colecciones: `OrganizationsAccessPolicy` filtra lectura
    pública a `operationalStatusLiteral === 'ACTIVE'` y `OrganizationsValidators` valida CNPJ con
    Módulo 11 (`EnterpriseCnpjSchema`); `MediaVaultAccessPolicy` restringe lectura/escritura a
    usuarios autenticados con rol autorizado; `CitizenUsersForensicHooks` eleva al primer usuario
    bootstrap incluyendo `forensicIdentificationGroup.isIdentityLegallyVerifiedBoolean: true`.
  - Aísla cookies con `cookiePrefix: '__Host-fd_cms'` en HTTPS producción (`__Host-fd_cms-token`) o
    `'fd_cms'` en desarrollo HTTP (`fd_cms-token`).
- **Lo que NO hace:**
  - No sustituye al Portal Ciudadano (`apps/floripa-dignidade`) ni comparte cookie con él
    (`__Host-fd_portal_session`).
  - No ejecuta `db push` automático en runtime (`database/03_payload_cms_schema.sql`).
  - No aloja todavía las colecciones editoriales de ADR 0034 (`municipal-secretariats`,
    `news-articles`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Control de Acceso Fail-Closed en `/` (`ResolveCmsSessionSnapshot`):** Evalúa en servidor
   (`force-dynamic`) la cookie `HttpOnly` con `payload.auth({ headers, canSetHeaders: false })`
   propagando `x-floripa-correlation-id`.
2. **Bootstrap Seguro del Primer Administrador:** `CitizenUsersAccessPolicy` bloquea registro
   anónimo tras `totalDocs > 0`; `CitizenUsersForensicHooks.beforeChange` asigna
   `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y
   `forensicIdentificationGroup.isIdentityLegallyVerifiedBoolean = true`.
3. **Políticas RBAC de Lectura sin Fugas:** `OrganizationsAccessPolicy` limita lecturas anónimas a
   `ACTIVE`; `MediaVaultAccessPolicy` exige sesión autenticada válida para consultar metadatos.
4. **Endurecimiento `next.config.js` y ESLint:** Sin `hostname: '**'`, con
   `GlobalSecurityHeaders.json` en `headers()`, reglas `@next/next` `core-web-vitals` activas y
   `process.env` restringido a archivos servidor/configuración.
5. **Privacidad LGPD y Source-First:** Cero PII en hooks/telemetría, cero `allowJs`, cero
   `tsBuildInfoFile` en `dist/out-tsc/` y todos los aparatos TypeScript `<= 150` líneas.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`apps/content-manager-system` + `database/03_`)

```text
apps/content-manager-system/
├── package.json | project.json | next.config.js | vercel.json | eslint.config.mjs
├── tsconfig.json | tsconfig.app.json | next-env.d.ts
├── public/
│   ├── brand/{favicon.ico, favicon/{favicon.ico, favicon.svg}}
│   └── meta/opengraph-image.png
└── src/
    ├── payload.config.ts                                      # Config central Payload 3.84+ (<= 150 líneas)
    ├── utility/pathUtility.ts                                 # ResolveAbsolutePath
    ├── infrastructure/
    │   ├── CmsOriginConfigurationHelpers.ts                   # Normalización serverURL / CSRF / CORS
    │   ├── PostgresConnectionHelpers.ts                       # Purga sslmode y TLS CA
    │   ├── PostgresDatabaseAdapter.ts                         # Pooler + push:false + tablesFilter (<= 150 líneas)
    │   ├── CloudStoragePlugin.ts                              # S3 Storage Supabase para media-vault
    │   ├── LexicalRichTextEditor.ts                           # Editor Lexical (reemplaza LexicalEditorSovereign)
    │   └── auth/
    │       ├── schemas/CmsSessionSnapshot.schema.ts
    │       ├── CmsSessionEvaluationHelpers.ts                 # Evaluación sesión/bootstrap/Fail-Closed
    │       └── ResolveCmsSessionSnapshot.ts                   # Verificador server-side (<= 150 líneas)
    ├── collections/
    │   ├── identity/{CitizenUsers.collection.ts, citizen-users/{CitizenUsersAccessPolicy,CitizenUsersFields,CitizenUsersForensicHooks}.ts}
    │   ├── governance/{Organizations.collection.ts, organizations/{OrganizationsAccessPolicy,OrganizationsFields,OrganizationsValidators,OrganizationsForensicHooks}.ts}
    │   └── infrastructure/{MediaVault.collection.ts, media-vault/{MediaVaultAccessPolicy,MediaVaultFields,MediaVaultForensicHooks,MediaVaultUploadConfig}.ts}
    └── app/
        ├── (app)/{layout.tsx, page.tsx, components/{CmsAuthenticatedDashboard,CmsLogoutButton,CmsRestrictedAccessGate}.tsx}
        ├── (payload)/{layout.tsx, admin/{importMap.ts, [[...segments]]/page.tsx}, api/{[...payload],graphql}/route.ts}
        ├── components/LearningMaterialsSection.tsx            # Clases .cms-learning-* WCAG AAA
        ├── fonts.ts
        └── global.css
```

### 4.2. Ficha Funcional Consolidada (Ola 6.2)

- **Configuración y Seguridad Perimetral:** `next.config.js` aplica `GlobalSecurityHeaders.json` y
  `remotePatterns` HTTPS estrictos; `eslint.config.mjs` activa `@next/next` `core-web-vitals` y
  acota `process.env`; `tsconfig*.json` elimina `allowJs` y `tsBuildInfoFile` en `dist/out-tsc/`.
- **Infraestructura y Auth:** `ResolveCmsSessionSnapshot`, `PostgresDatabaseAdapter` y
  `payload.config.ts` atomizados a `<= 150` líneas con helpers dedicados, `ResolveAbsolutePath` y
  `LexicalRichTextEditor` sin terminología heredada.
- **Colecciones y Hooks:** `OrganizationsAccessPolicy` (`ACTIVE`), `OrganizationsValidators`
  (`EnterpriseCnpjSchema` Módulo 11), `MediaVaultAccessPolicy` (Fail-Closed autenticado) y
  `CitizenUsersForensicHooks` (nesting correcto de `forensicIdentificationGroup`).
- **UI y Activos `public/`:** `CmsAuthenticatedDashboard` recibe `portalPublicUrlLiteral` desde
  `(app)/page.tsx`; `LearningMaterialsSection` usa `.cms-learning-*` en `global.css` (sin
  dependencia muerta de Tailwind); `public/` provisto con `favicon.svg`, `favicon.ico` y
  `opengraph-image.png`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 6.2 (`apps/content-manager-system`) completada:**
  - `OrganizationsAccessPolicy` (`ACTIVE` público), `OrganizationsValidators` (CNPJ Módulo 11),
    `MediaVaultAccessPolicy` (lectura autenticada) y fix de `forensicIdentificationGroup` en
    `CitizenUsersForensicHooks`.
  - Hardening en `next.config.js` (`GlobalSecurityHeaders.json` + `remotePatterns` HTTPS estrictos +
    `transpilePackages` limpio), `eslint.config.mjs` (`core-web-vitals` + acotación `process.env`),
    `package.json` (retiro de `identity`) y `tsconfig*.json` (_Source-First_ puro).
  - Atomización `<= 150` líneas, eliminación de casteos `as`, purga `*Sovereign*`, parametrización
    de URL del Portal, reparación de estilos `LearningMaterialsSection` y provisión de `public/`.
- **`[PARCIAL]`** Bootstrap del primer administrador en Supabase (`citizen_users` con `0` filas
  hasta ejecutar `/admin/create-first-user`).
- **`[PROYECTADO]`** Colecciones editoriales `ADR 0034` (`municipal-secretariats`, `news-articles`),
  webhook de revalidación hacia el Portal (`POST /api/cms/revalidate`) y directorio
  `src/migrations/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):** `@floripa-dignidade/contracts`,
  `@floripa-dignidade/environment-validator`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/telemetry`, `@payloadcms/*`, `next`, `react`, `react-dom`, `lucide-react`,
  `sharp`, `graphql`, `zod`.
- **Persistencia:** `database/03_payload_cms_schema.sql` (`10` tablas + `2` enums en `public`) +
  bucket `media-vault` (Supabase S3).

---

## 7. Desalineamientos Resueltos y Mejoras Graduales Futuras

- **Resuelto en Ola 6.2:** Lectura pública irrestricta en `Organizations` y `MediaVault`, falta de
  validación CNPJ Módulo 11, `hostname: '**'` y falta de cabeceras de seguridad en `next.config.js`,
  bug de nesting `forensicIdentificationGroup` en bootstrap, clases Tailwind muertas en
  `LearningMaterialsSection`, URL hardcoded del Portal, activos `public/` faltantes, archivos
  `> 150` líneas, casteos `as`, `allowJs` / `dist/out-tsc/` en `tsconfig*` y deuda léxica
  (`LexicalEditorSovereign`, `ResolveAbsoluteSovereignPath`).
- **Pendiente para fases posteriores:** Ejecutar bootstrap inicial de `citizen_users` en `/admin`,
  añadir pruebas espejo en `tests/` (Ola 6.3) e implementar colecciones editoriales ADR 0034 +
  `src/migrations/` post-deploy.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\03_payload_cms_schema.sql
```
