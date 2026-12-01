# Actualización Incremental: Cierre Integral de Ola 6.2 (`apps/content-manager-system`)

**Fecha:** `2026-12-01 13:55` (`America/Sao_Paulo`)  
**Alcance:** `apps/content-manager-system` (Lote 6.2-A + Lote 6.2-B)

---

## Resumen de Cambios Aplicados

1. **Seguridad HTTP, ESLint y Manifiestos (`Lote 6.2-A`):**
   - Endurecido `next.config.js` con `GlobalSecurityHeaders.json` en `headers()`, lista blanca HTTPS
     estricta en `images.remotePatterns` (eliminado `hostname: '**'`) y `transpilePackages`
     alineado.
   - Activadas reglas `@next/next` `core-web-vitals` y acotado `process.env` en `eslint.config.mjs`.
   - Limpiado `package.json` (retiro de `@floripa-dignidade/identity` sin uso), `tsconfig.json`,
     `tsconfig.app.json` (retiro de `allowJs` y `tsBuildInfoFile` hacia `dist/out-tsc/`, alineación
     `paths` con `context-snapshot-engine`) y `next-env.d.ts`.
   - Atomizados `PostgresDatabaseAdapter.ts` (`PostgresConnectionHelpers.ts`), `payload.config.ts`
     (`CmsOriginConfigurationHelpers.ts`), `pathUtility.ts` (`ResolveAbsolutePath`) y
     `LexicalRichTextEditor.ts` (reemplazando `LexicalEditorSovereign.ts`).
2. **Auth, Colecciones RBAC, UI y Activos `public/` (`Lote 6.2-B`):**
   - Atomizado `ResolveCmsSessionSnapshot.ts` (`CmsSessionEvaluationHelpers.ts`) sin
     `as unknown as Record` y con propagación de `x-floripa-correlation-id`.
   - Filtrado `OrganizationsAccessPolicy.read` a `'ACTIVE'` para no privilegiados; agregada
     validación CNPJ Módulo 11 (`EnterpriseCnpjSchema`) en `OrganizationsValidators.ts` /
     `OrganizationsFields.ts`; restringido `MediaVaultAccessPolicy.read` a sesiones autenticadas.
   - Corregido el bug de nesting `forensicIdentificationGroup.isIdentityLegallyVerifiedBoolean`
     durante el bootstrap en `CitizenUsersForensicHooks.ts` y eliminados todos los casteos `as` en
     políticas y hooks.
   - Parametrizada la URL del Portal en `(app)/page.tsx` $\rightarrow$
     `CmsAuthenticatedDashboard.tsx`; corregido `LearningMaterialsSection.tsx` + `global.css`
     sustituyendo clases muertas de Tailwind por `.cms-learning-*` WCAG AAA.
   - Añadido `public/brand/favicon/favicon.svg` y comando `sharp` para generar `/brand/favicon.ico`,
     `/brand/favicon/favicon.ico` y `/meta/opengraph-image.png`.
