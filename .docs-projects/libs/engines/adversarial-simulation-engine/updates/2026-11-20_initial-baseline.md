# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/adversarial-simulation-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/adversarial-simulation-engine`
  (`v1.3.0`, 23 archivos).
- **Capacidades registradas:** `LoadAdversarialArsenal` (8 vectores SQLi/XSS),
  `ExecuteAdversarialFuzzing`, `ConsolidateForensicReport`, `ExportShannonForensicReport`,
  `EvaluateAuditIntegrityVerdict` y `ExecuteSecurityAuditPipeline`.
- **Hallazgos críticos:**
  1. Pasar un `ZodObject` al fuzzer con payloads `string` puros produce falso negativo de brechas
     (rechazo por tipo, no por contenido).
  2. `EvaluateAuditIntegrityVerdict` emite `AUDIT_VERDICT_APPROVED` incluso cuando hay
     vulnerabilidades `HIGH_RISK` (solo reprueba `CRITICAL_COLLAPSE`).
  3. `README.md` documenta adaptadores SARIF/NeuralSentinel y target `nx run ...:audit` aún no
     implementados.
- **Siguiente paso:** Verificar en `libs/tools` y `scripts` quién invoca
  `ExecuteSecurityAuditPipeline`.
