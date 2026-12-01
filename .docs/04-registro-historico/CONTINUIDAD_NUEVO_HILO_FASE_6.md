# PROTOCOLO DE CONTINUIDAD E HIDRATACIÓN: FASE 6 (RECONCILIACIÓN) Y FASE 7 (PURGA)

**Código:** FD-DOC-HYDRATE-05 / OEDP-V18.1  
**Fecha de Emisión:** 2026-11-22  
**Autor:** Principal Software Architect & Lead Security Auditor  
**Ámbito:** Monorepo `floripa-dignidade` (`.docs/`, `.docs-projects/`, `database/`, `apps/`,
`libs/`, `tests/`, `scripts/`)  
**Raíz Local:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`  
**Herramienta de Captura:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\_granular-snapshoots`

---

## 1. ESTADO DEL ARTE Y CONQUISTAS CONSOLIDADAS (PUNTO DE PARTIDA)

El ecosistema **Floripa Dignidade** ha superado con éxito la nivelación constitucional de su
arquitectura documental. La sesión `6c04a24c-cbc8-43bd-aaa2-b6f8995ce76d` quedó sellada en el ledger
append-only tras completar las siguientes compuertas:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ MONOREPO FLORIPA DIGNIDADE: BALANCE DOCUMENTAL CONSOLIDADO                   │
├──────────────────────────────────────────────────────────────────────────────┤
│ [x] FASE 0: Cimientos y Tableros (TODO-DOCS.md, 00_prompt_maestro, specs)    │
│ [x] FASE 1: Prompts Granulares 01 a 07 (.docs/05-prompts-actualizacion-ia/)  │
│ [x] FASE 2: Gobernanza y Calidad (.docs/00-gobernanza-y-calidad/ 00 a 03)    │
│ [x] FASE 3: Arquitectura Técnica (.docs/01-arquitectura-tecnica/ 8 docs)     │
│ [x] FASE 4: Especificaciones de Dominio (.docs/02-especificaciones- 3 docs)  │
│ [x] FASE 5: Estrategia, Backlogs y Registro Histórico (8/8 completadas):    │
│     ├── 5.1.1: 01_evolucion_institucional_osc_mrosc.md (Nivelado a MROSC)    │
│     ├── 5.1.2: 02_requerimientos_tecnicos_y_financiamiento.md (Ingesta/Tier) │
│     ├── 5.1.3: 03_integracion_oidc_gov_br.md (OIDC PKCE + Cookies __Host-)   │
│     ├── 5.2.1: 01_backlog_operativo_pre_vuelo.md (Reconstruido sin elisión)  │
│     ├── 5.2.2: 02_plan_provisionamiento_base_de_datos_supabase.md (15/17 [x])│
│     ├── 5.2.3: 03_mejoras_evolutivas_futuras.md (Filtro P0-P3 sin sobreing.) │
│     ├── 5.3.1: BITACORA.md (Saneada duplicación HITO 01-04 e hitos 17 a 19)  │
│     └── 5.3.2: Migración física y cierre de Bitácora de Hidratación:         │
│           ├── SnapshotIgnoreCatalog.ts (Exclusión de cuarentena y cachés)    │
│           ├── NodeContextEnvironmentAdapter.ts (Fix porcelain trim + ruido)  │
│           ├── VerboseJournalManager.ts (Rutas 04-registro-historico/)        │
│           ├── Traslado físico: session-ledger.jsonl y BITACORA_HIDRATACION.md│
│           ├── BuildGranularContextSnapshot.spec.ts (Tests espejo en verde)   │
│           ├── record-verbose-journal.ts (Paths y filtro defensivo anti-ruido)│
│           ├── 00_prompt_maestro (Reparado cierre de bloque Markdown)         │
│           └── pnpm journal:log ejecutado (Sesión 6c04a24c sellada en disco) │
│ [x] FASE 6.2: Auditoría y Consolidación de tests/ (@floripa-dignidade/qa)   │
│                                                                              │
│ [ ] FASE 6.1: RECONCILIACIÓN DE .docs-projects/ (PRÓXIMO PASO CRÍTICO)       │
│ [ ] FASE 7:   PURGA CONTROLADA DE CUARENTENA Y _docs/ (CIERRE DEFINITIVO)    │
└──────────────────────────────────────────────────────────────────────────────┘

2. HOJA DE RUTA DETALLADA PARA EL NUEVO HILO
El nuevo hilo de conversación tiene dos misiones secuenciales obligatorias:
MISIÓN A: Fase 6.1 — Auditoría y Reconciliación de .docs-projects/
La carpeta .docs-projects/ (70 archivos, ~116k tokens) actúa como la memoria conceptual viva del monorepo (34/34 bloques). Sin embargo, fue generada el 2026-11-20 y presenta desalineamientos históricos frente a la realidad constatada en el código fuente y en los nuevos estándares canónicos de .docs/.
Plan de Reconciliación por Bloques (Uno a Uno):
Bloque Cimientos y Datos (Prioridad Inmediata):
.docs-projects/database/CONTEXT-database.md: Sincronizar el inventario real. Ya no son solo 3 migraciones preliminares; debe reflejar 00_migration_master_schema.sql, 02_ecosystem_operational_ledgers.sql (9 tablas + media-vault), 03_payload_cms_schema.sql (10 tablas CMS) y la eliminación de 01_identity_identities_ledger.sql.
.docs-projects/libs/contracts/CONTEXT-contracts.md: Registrar el estado auditado de roles RBAC, la unificación pendiente de IdentityAccessRole
→
→
 UserAccessRole y la corrección de INFRASTRUCTURE_CORE_AUDITOR en i18n/.
Bloque Ingesta y Finanzas:
.docs-projects/libs/engines/data-ingestion-engine/CONTEXT-data-ingestion-engine.md: Eliminar menciones a scraping HTML genérico no implementado; documentar el cliente REST real sobre transparencia.florianopolis.sc.gov.br/api/v1/despesas con fallback de 3 partidas.
.docs-projects/libs/engines/financial-ingestion-engine/CONTEXT-financial-ingestion-engine.md: Sincronizar la ingesta .xlsx real con exceljs, el mapeo a project_financial_ledger y la corrección de ?on_conflict=.
Bloque Motores Analíticos y Módulos:
Sincronizar CONTEXT-impact-analytics-engine.md (fórmula de consenso, exportaciones de src/index.ts).
Sincronizar CONTEXT-reputation-engine.md (corrección de metadata['veracityAuditOutput']).
Sincronizar CONTEXT-messaging-engine.md (desacoplamiento de usePresenceTransmissionConnector hacia /api/presence/sync y roles de ValidateGroupCreationAuthority).
Sincronizar CONTEXT-newsletter.md (incorporación del enlace clicable en GenerateDoubleOptInEmailHtml).
Bloque Apps y Tooling:
Sincronizar CONTEXT-floripa-dignidade.md y CONTEXT-content-manager-system.md con las rutas, cookies y hardening verificados.
Actualizar .docs-projects/INDEX-ECOSYSTEM.md reflejando el estado reconciliado de los 34 bloques.
MISIÓN B: Fase 7 — Purga Física Controlada de Cuarentena y _docs/
Una vez reconciliado .docs-projects/, se procederá a:
Eliminar los 26 archivos de .docs/99-archivo-legado-para-purga/ (cuyos receptores ya están 100% aprobados en [x]).
Verificar que ninguna herramienta ni script dependa de _docs/ y eliminar la carpeta heredada _docs/ (43 archivos).
Registrar el commit final de purga mediante pnpm journal:log y actualizar TODO-DOCS.md al 100% completado.
3. PROTOCOLO OPERATIVO PARA LA IA EN EL NUEVO HILO
Pacing Serial Inviolable (1 archivo = 1 turno): La IA intervendrá un único archivo conceptual (CONTEXT-<workspace>.md) por respuesta.
Estructura Canónica de .docs-projects/ (8 Secciones Obligatorias):
Encabezado y Metadatos
Objetivo Ontológico y Fronteras (Qué SÍ hace vs. Qué NO hace)
Convenciones e Invariantes Obligatorios
Arquitectura Interna y Mapa de Aparatos (Árbol lógico + Ficha funcional)
Estado de Avance Real ([IMPLEMENTADO], [PARCIAL], [PROYECTADO])
Dependencias y Flujo de Datos
Desalineamientos Detectados y Propuestas de Mejora Gradual (Actualizar lo resuelto y asentar deuda viva)
Guía de Snapshots Granulares
Registro de Actualización Incremental: Por cada CONTEXT-*.md modificado, la IA entregará su correspondiente archivo updates/YYYY-MM-DD_<tema>.md.
Entrega Íntegra sin Elisiones: Prohibido usar // ... resto del contenido .... Toda entrega debe ser un bloque de código completo listo para sustituir el archivo en disco.

---


```
