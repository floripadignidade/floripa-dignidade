┌────────────────────────────────────────────────────────────────────────────────────────┐ │ ROADMAP
MAESTRO DE IMPLEMENTACIÓN: FASE 8 — MVP INTEGRAL DE ÉLITE (100% COMPLETADA) │
├────────────────────────────────────────────────────────────────────────────────────────┤ │ [x]
FASE 8.1: SUBSISTEMA DE AUTENTICACIÓN CIUDADANA, MODAL UNIFICADO Y DASHBOARDS │ │ [x] FASE 8.2:
DASHBOARDS CÍVICOS Y VISUALIZACIÓN FISCAL EN EL PORTAL │ │ [x] FASE 8.3: DASHBOARD ADMINISTRATIVO,
CONSOLA SRE Y BOOTSTRAP CMS │ │ [x] FASE 8.4: PERFECCIÓN ESTÉTICA, ACTIVOS MULTIMEDIA Y
ACCESIBILIDAD WCAG AAA │ │ [x] FASE 8.5: RED DE PRUEBAS ESPEJO (QA-MIRROR) Y COBERTURA DE
INTEGRACIÓN │ │ [x] FASE 8.6: HIGIENE P2 RESIDUAL DE TOOLING, LIMPIEZA Y CIERRE DE MEMORIA │
└────────────────────────────────────────────────────────────────────────────────────────┘

FASE 8.1: SUBSISTEMA DE AUTENTICACIÓN CIUDADANA, MODAL UNIFICADO Y DASHBOARDS POR ROL [COMPLETADA]

- [x] 8.1.1. Endpoints
      `/api/auth/{session,logout,register,login,oauth/[provider]/start,oauth/[provider]/callback}`.
- [x] 8.1.2. Matriz diferenciada en `/observatorio/gastos-publicos` y 4 dashboards (`/perfil`,
      `/gestion`, `/administracion`, `/auditoria`).
- [x] 8.1.3. Modal accesible `PortalAccessModalDialog` conectado a `PortalAccessModalActions` y
      `/api/auth/oauth/[provider]/start`.
- [x] 8.1.4. `EvaluatePasswordStrength`, PBKDF2-SHA256, lockout, PKCE S256, `gov.br` trust y
      `database/04_citizen_credentials_and_sessions.sql`.

FASE 8.2: DASHBOARDS CÍVICOS Y VISUALIZACIÓN FISCAL EN EL PORTAL [COMPLETADA]

- [x] 8.2.1. Filtros multi-criterio, `AccessibleBarChart`, `BudgetTrendLine` y
      `ObservatoryCognitiveRiskBadge` (`BrainOrchestrator`).
- [x] 8.2.2. Exportación CSV segura anti-inyección y telemetría SRE en
      `ObservatoryInteractiveHeader`.

FASE 8.3: DASHBOARD ADMINISTRATIVO, CONSOLA SRE Y BOOTSTRAP CMS [COMPLETADA]

- [x] 8.3.1. Auditoría y certificación del bootstrap CMS (`CitizenUsersAccessPolicy`,
      `CitizenUsersFields`, `CitizenUsersForensicHooks`).
- [x] 8.3.2. Métricas reales (`organizations`, `citizen-users`, `media-vault`) en `(app)/page.tsx` y
      visor forense `CmsTelemetryLogsViewer` (`GET /api/sre/telemetry`) con redacción LGPD y estilos
      WCAG AAA.

FASE 8.4: PERFECCIÓN ESTÉTICA, ACTIVOS MULTIMEDIA Y ACCESIBILIDAD WCAG AAA [COMPLETADA]

- [x] 8.4.1. Certificación física completa de activos de marca, favicons, PWA
      (`manifest.webmanifest`) y metadatos `meta/` en `public/` del Portal y CMS.
- [x] 8.4.2. Transición GPU `translateX(±24px)` (`cubic-bezier(0.16, 1, 0.3, 1)`), supresión
      `prefers-reduced-motion` y portadas WebP en `transparency.json` / respaldos.
- [x] 8.4.3. Búsqueda global viva (`GET /api/search`) con agrupación por entidad, resaltado de
      coincidencias y navegación completa por teclado (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`).

FASE 8.5: RED DE PRUEBAS ESPEJO (QA-MIRROR) Y COBERTURA DE INTEGRACIÓN [COMPLETADA]

- [x] 8.5.1. `SessionGateways.spec.ts`, `CredentialsGateways.spec.ts` y `OAuthGateways.spec.ts`.
- [x] 8.5.2. `PasswordStrength.spec.ts`, `PortalAccessModal.spec.ts` y `AccessibleCharts.spec.ts`.
- [x] 8.5.3. Actualización de `tests/package.json` y `collectCoverageFrom` en
      `tests/jest.config.ts`.

FASE 8.6: HIGIENE P2 RESIDUAL Y CIERRE DE MEMORIA [COMPLETADA]

- [x] 8.6.1. `libs/tools`: versión `1.3.7` en `package.json`, retiro de `TOOLS_BUNKER_VERSION`,
      `SUPABASE_DB_ROOT_CERT_PEM` en `AuditPostgresDatabaseProbe.ts` y
      `ResolveWorkspaceRootDirectory()` en `AuditCloudInfrastructureSecrets.ts`.
- [x] 8.6.2. Limpieza de subcarpetas vacías en `analytics`, `health-analysis` y `social-media`.
- [x] 8.6.3. Actualización integral de `.docs-projects/`, `.docs/TODO-DOCS.md` y registro histórico
      vía `pnpm journal:log`.
