# UPDATE 2026-11-27 20:58 — Ola 2.4 (`libs/core/analytics`): Exportaciones Nominales Explícitas en `src/index.ts`

- **Contexto:** Cuarto aparato serial de la Ola 2.4 (`@floripa-dignidade/analytics`).
  `libs/core/analytics/src/index.ts` empleaba `export *` sobre `AnalyticsEvent.schema.ts` y
  `AnalyticsI18n.schema.ts` y citaba `OEDP-V14.0`.
- **Cambios consolidados:**
  - Reemplazado `export *` por exportaciones nominales explícitas (`AnalyticsEventSchema`,
    `UserIdentifierSchema`, `type IAnalyticsEvent`, `type UserIdentifier`, `AnalyticsI18nSchema`,
    `type IAnalyticsI18n`, `CaptureAnalyticsEvent`, `CORE_ANALYTICS_VERSION`) en `src/index.ts`.
  - Nivelada la cabecera TSDoc a `OEDP-V18.1` e ISO/IEC 11179 y verificado el radio de consumo
    (`AnalyticsEventIngestRequest.schema.ts`).
  - Actualizada `.docs-projects/libs/core/analytics/CONTEXT-analytics.md` (§3, §4.1, §4.2.A, §5, §6
    y §7).
- **Siguiente paso:** Nivelar `package.json`, `project.json`, `tsconfig.json`, `tsconfig.lib.json` y
  `README.md` para sellar el cierre `5/5` de la Ola 2.4 (`@floripa-dignidade/analytics`).
