UPDATE 2026-11-20 — Línea Base Inicial (scripts) Contexto: Auditoría conceptual completa del búnker
de disparadores CLI y automatización scripts (@floripa-dignidade/scripts v1.1.1, 17 archivos,
~23,501 tokens). Capacidades registradas: 12 Runners CLI ejecutables vía tsx y Nx
(scripts/project.json): Compilación lingüística Fail-Fast (run-weaver.ts ->
internationalization-build con caché Nx por inputs/outputs). Auditoría cloud en vivo y matriz ANSI
(audit-cloud-infrastructure-secrets.ts -> audit-infrastructure). Suite operacional de Supabase con
carga condicional --env-file-if-exists=.env (audit-supabase-connection.ts,
audit-supabase-resources.ts, dump-supabase-snapshot.ts, provision-supabase-database.ts con modo
seguro --dry-run por defecto y --apply explícito). Gobernanza e higiene del monorepo
(audit-workspace-conformance.ts, audit-exceptions.ts, purge-rogue-emissions.ts con modo CI
no-interactivo --ci/--yes/CI=true sobre libs/). Ingesta financiera interactiva
(ingest-financial-budget.ts). Memoria operativa e hidratación para IA (generate-context-snapshot.ts
-> BuildGranularContextSnapshot, record-verbose-journal.ts -> AppendVerboseJournalEntry para
.docs/journal/session-ledger.jsonl y .docs/BITACORA_HIDRATACION.md).

Hallazgos críticos y deuda registrada: Violación del Trigger Pattern y límite físico de líneas en
record-verbose-journal.ts (411 líneas) y generate-context-snapshot.ts (242 líneas) por alojar lógica
de parseo, validación Zod y prompts interactivos en lugar de delegarla a libs/\*; dependencia
fantasma de zod en scripts/package.json; exportación raíz "." hacia ./src/run-weaver.ts con efecto
secundario process.exit() pese a "sideEffects": false; herencia directa en tsconfig.lib.json
saltando ./tsconfig.json; duplicación de tablas ANSI en 7 runners; y README.md desactualizado
(OEDP-V13.0).

Siguiente paso: Proceder con el Workspace #34 (tests, 13 archivos), último workspace de la cola
(directorio [IGNORADO] en el snapshot estándar, mediante node snapshot-manual.js).

---
