# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`apps/floripa-dignidade`)

- **Contexto:** Auditoría integral y reconstrucción de
  `.docs-projects/apps/floripa-dignidade/CONTEXT-floripa-dignidade.md` frente a los `180` archivos
  físicos verificados en los sub-snapshots `10A` (`50`), `10B` (`72`) y `10C` (`58`) (Fase 6.1 de
  `TODO-DOCS.md`). Con este cierre se completa el `100%` de `apps/` (`2/2`).
- **Cambios consolidados:**
  - Reparado el formato Markdown colapsado en las secciones `1` a `8`, estandarizando la ficha bajo
    las `8` secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]` y conteos
    reales de líneas.
  - Verificados en código fuente los `5` API Gateways y las `8` rutas `[locale]/*`: confirmada la
    ruptura de `correlationIdentifier` en `newsletter/subscribe/route.ts` (línea `66`),
    `newsletter/confirm/route.ts` (línea `50`) y `whatsapp/webhook`, la comparación `===` en
    `ValidateWhatsAppHandshake.ts`, el doble reporte `ReportForensicException`, la ausencia de
    `coverImageUrlLiteral` y `translateX` en `transparencia/`, los textos hardcoded en
    Observatorio/`NewsletterConversionZone`/`ValuePropositionGrid`, los `34` archivos en `src/`
    `> 150` líneas, el `0` consumo real de `framer-motion` y de los `6` paquetes extra en
    `next.config.js`, y el estado mínimo de `public/`.
  - Documentada la contaminación previa de `updates/2026-11-20_initial-baseline.md` (cuyas primeras
    líneas mezclaron el registro de `environment-validator`) para limpieza en consolidación.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`
    (`_granular-snapshoots`).
