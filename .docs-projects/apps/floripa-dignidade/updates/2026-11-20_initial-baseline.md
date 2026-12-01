- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/environment-validator` (`1.2.0`
  en `package.json` / `'1.3.1'` en `CORE_ENVIRONMENT_VALIDATOR_VERSION`).
- **Capacidades registradas:** Aduana Fail-Fast de 20 variables de entorno (`EnvironmentSchema`), 16
  Branded Token schemas (`EnvironmentTokens.schema.ts`), aislamiento de `process.env`
  (`GatherEnvironmentMetadata`), reporte seguro sin fuga de valores
  (`ReportEnvironmentIntegrityViolation`), detección de drivers IA activos y paridad i18n trilingüe
  (`pt-BR`, `es-ES`, `en-US`).
- **Desalineamientos clave:** Desfase menor de versión (`1.2.0` vs `1.3.1`), `project.json`
  `typecheck` declara `outputs` hacia `dist/out-tsc/` sin `--noEmit` explícito, esquema monolítico
  de 20 variables para todos los contextos y nombre de archivo heredado
  `ValidateEnvironmentAduana.ts`.

---

UPDATE 2026-11-20 — Línea Base Inicial (apps/floripa-dignidade) Contexto: Auditoría forense y
conceptual completa del portal ciudadano principal apps/floripa-dignidade
(@floripa-dignidade/floripa-dignidade v1.1.0, Next.js 16.1.7 App Router + React 19, 177 archivos de
código, ~172,408 tokens). Capacidades registradas: Arranque y Perímetro de Red: Validación Fail-Fast
de entorno en servidor (instrumentation.ts -> ValidateEnvironmentContract), interceptor Edge Next.js
16 (src/proxy.ts -> GlobalRequestOrchestrator) con exclusiones de bóvedas estáticas (brand, meta,
/api), redirección automática de idioma (src/app/page.tsx, src/app/not-found.tsx), carcasa raíz con
PersistenceGuardian y tipografías Inter/Lexend (ADR 0029). 5 API Gateways Serverless (Edge +
Node.js): POST /api/analytics/events (Edge): escudo anti-DoS de 16 KiB, cuotas de payload (32 claves
/ 8 KiB), anonimización LGPD (hash SHA-256 de userIdentifier + redacción recursiva de PII) y
escritura en public.system_telemetry_logs. POST /api/telemetry/ingest (Edge): escudo anti-DoS de 64
KiB, lotes polimórficos de hasta 25 señales y persistencia PostgREST con timeout de 8 s. POST
/api/newsletter/subscribe & GET /api/newsletter/confirm (Edge): ciclo completo Double Opt-In con
redirección localizada hacia /newsletter/welcome, /newsletter/invalid-token o /error. GET/POST
/api/whatsapp/webhook (Node.js): handshake hub.verify_token de Meta y verificación criptográfica
HMAC-SHA256 (X-Hub-Signature-256 -> ValidateMetaSignature + ProcessIncomingWhatsAppEvent). 8 Rutas
Localizadas (/[locale]/\* en pt-BR, es-ES, en-US): Frontpage (/), Identidad (/identidad), Periódico
de Transparencia Activa (/transparencia con carrusel Hero WCAG 2.2 SC 2.2.2 de 5 s y tabs por
secretaría sin recarga CLS = 0), Prensa (/prensa), Canal de Denuncia (/denuncia), Observatorio de
Gastos Públicos (/observatorio/gastos-publicos en modo force-dynamic consumiendo
SyncMunicipalityExpenditure y MaskCitizenIdentity), vistas post-suscripción (/newsletter/welcome,
/newsletter/invalid-token) y contingencia/seguridad (/error, /unauthorized). Infraestructura i18n
Resiliente (ADR 0030): Cascada de 5 niveles (diccionario compilado Weaver -> silo local JSON ->
variante base ISO 639 -> pt-BR -> fallback inmutable en memoria) con validación Zod .readonly(),
metadatos SEO/hreflang dinámicos y telemetría de contingencia. Hallazgos críticos y deuda
registrada: Bypass RBAC temporal en ValidateObservatoryAccess.ts (rol hardcodeado sin verificar
cookie \_\_Host-), endpoints públicos /api/telemetry/ingest y /api/analytics/events sin
rate-limiting/CSRF sobre SUPABASE_SERVICE_ROLE_KEY, CTAs de FrontpageHero.tsx y exportación de
ObservatoryHeader.tsx sin acción real (solo telemetría), contenido editorial estático aún
desconectado de apps/content-manager-system, literales duros en español/portugués/inglés dentro de
NewsletterConversionZone y componentes del Observatorio, <html lang="pt-BR"> estático en RootLayout,
not-found.tsx con redirect 307 en lugar de 404, duplicación masiva de cargadores i18n en 8 rutas y
ausencia de tests ejecutables en src/. Siguiente paso: Proceder con el Workspace #32 (libs/tools, 89
archivos), motor de compilación i18n Weaver y auditorías CLI del monorepo.

---
