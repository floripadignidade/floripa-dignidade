# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/context-snapshot-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/context-snapshot-engine`
  (`v1.0.0`, 20 archivos).
- **Capacidades registradas:** Pipeline hexagonal de 4 capas (`BuildGranularContextSnapshot`), AST
  TypeScript Compiler API, grafo de impacto `@nx/devkit`, escudo de 11 reglas regex
  (`RedactSensitiveSecrets`), empaquetado con degradación AST y `VerboseJournalManager`.
- **Hallazgos críticos:**
  1. Bug `stdout.trim()` + `slice(3)` en `parseGitStatusPathsCollection` recorta el primer carácter
     del primer archivo modificado en `git status --porcelain`.
  2. `ReadVerboseJournalEntries` carece de `try/catch` por línea en `session-ledger.jsonl`.
  3. `.docs-projects/` aún no cuenta con prioridad/manejo especial frente a `DOC_MARKDOWN` general
     (se trunca a 12 líneas en Capa 2).
- **Siguiente paso:** Revisar su invocación desde `scripts/` cuando se audite el Bloque 7 y corregir
  `trimEnd` en `parseGitStatusPathsCollection`.
