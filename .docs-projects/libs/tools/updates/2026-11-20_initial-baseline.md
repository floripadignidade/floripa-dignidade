UPDATE 2026-11-20 — Línea Base Inicial (libs/tools) Contexto: Auditoría conceptual completa del
búnker de automatización, gobernanza y operaciones SRE libs/tools (@floripa-dignidade/tools, v1.3.2
en package.json / 1.3.6 en index.ts, 89 archivos, ~115,997 tokens). Capacidades registradas:
Compilador Lingüístico Weaver (i18n-builder): Descubrimiento concurrente de silos i18n/ en libs/ y
apps/, soporte dual (FOLDER*PER_LOCALE ADR 0030 y LEGACY_FLAT_FILE), auditoría estricta de paridad
de claves hoja frente a pt-BR, detección de colisiones de módulo, emisión determinista ordenada
hacia apps/floripa-dignidade/src/app/i18n/dictionaries/<locale>.json y reporte
reports/internationalization-audit-report.json. Auditor Activo de Infraestructura Cloud
(infrastructure-auditor): Ejecución paralela de sondas de red y criptografía para PostgreSQL
(handshake TCP + paquete binario SSLRequest), Supabase PostgREST, Supabase Storage S3
(implementación pura de firma AWS SigV4 HMAC-SHA256), Resend (tolerante a restricted_api_key),
Google Gemini API, Hugging Face Router (router.huggingface.co + normalización legacy) y Meta
WhatsApp (timingSafeEqual HMAC), persistiendo
reports/infrastructure/infrastructure-secrets-audit-report.json. Auditor Profundo, Volcado LGPD y
Provisionador SQL de Supabase (supabase-auditor): 4 orquestadores maestros (AuditSupabaseConnection,
AuditSupabaseResources, AuditSupabaseDumpSnapshot, ProvisionInitialSupabaseDatabase) con
introspección de pg_catalog/information_schema, contraste contra SUPABASE_EXPECTED_RESOURCES_CATALOG
(19 tablas), muestreo saneado LGPD (MaskCitizenIdentity + omisión de secretos [OMITTED_SECRET]) y
motor transaccional idempotente de migraciones database/*.sql con SHA-256 y pg*advisory_xact_lock en
modo DRY_RUN/APPLY. Auditor de Conformidad del Monorepo (workspace-conformance): Escaneo de
package.json (type: "module", drift @nx/*), project.json (tríada de tags scope:_/type:_/platform:_)
y tsconfig_.json (extends, prohibición de baseUrl, Project Service y referencias circulares).
Auditor de Build, Higiene SRE e Ingesta Financiera CLI: AuditExceptionsBuildArtifacts,
ExecutePurgeOrchestrator/ExecuteRecursiveEmissionsPurge y ExecuteFinancialIngestionOrchestrator (con
lazy import de @floripa-dignidade/financial-ingestion-engine). Hallazgos críticos y deuda
registrada: Colisión de providerIdentifier en AuditGoogleGeminiCognitiveProbe (emite
'HUGGING_FACE_COGNITIVE_INFERENCE' por ausencia de variante Gemini en
InfrastructureProviderIdentifierSchema), divergencia project_financial_ledger vs
public_expenditure_ledgers en SUPABASE_EXPECTED_RESOURCES_CATALOG, código muerto i18n en
build-auditor (buildAuditor.json sin uso en .ts), acoplamiento de build-auditor a
@floripa-dignidade/exceptions bajo noEmit: true, uso de rejectUnauthorized: false en sockets TLS
cuando falta CA PEM, uso inconsistente de process.cwd() frente a ResolveWorkspaceRootDirectory(),
desfase de versión (1.3.2 vs 1.3.6) y ausencia de tests unitarios.

---
