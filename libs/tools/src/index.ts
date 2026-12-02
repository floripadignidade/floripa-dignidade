/**
 * @file libs/tools/src/index.ts
 * @section Tools & Automation - Package Entry Point
 * @description Único punto de exportación autorizado para las herramientas de
 * mantenimiento, auditoría de conformidad, secretos cloud y provisión Supabase.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const TOOLS_MODULE_VERSION = '1.3.7';

/**
 * @deprecated Utilizar `TOOLS_MODULE_VERSION` bajo el estándar OEDP-V18.1.
 */
export const TOOLS_BUNKER_VERSION = TOOLS_MODULE_VERSION;

export {
  BuildInternationalizationDictionaries,
  InternationalizationDictionaryBuilder,
} from './lib/i18n-builder/InternationalizationDictionaryBuilder';

export { ExecutePurgeOrchestrator } from './lib/maintenance-tools/ExecutePurgeOrchestrator';
export { ExecuteRecursiveEmissionsPurge } from './lib/maintenance-tools/ExecuteRecursiveEmissionsPurge';

export { AuditExceptionsBuildArtifacts } from './lib/build-auditor/AuditExceptionsBuildArtifacts';
export { AuditWorkspaceConformance } from './lib/workspace-conformance/AuditWorkspaceConformance';
export type { IWorkspaceConformanceReport } from './lib/workspace-conformance/schemas/WorkspaceConformanceReport.schema';

export { AuditCloudInfrastructureSecrets } from './lib/infrastructure-auditor/AuditCloudInfrastructureSecrets';
export { RenderCloudInfrastructureAuditMatrix } from './lib/infrastructure-auditor/atoms/RenderCloudInfrastructureAuditMatrix';
export { AuditOpenAICompatibleCognitiveProbe } from './lib/infrastructure-auditor/probes/AuditOpenAICompatibleCognitiveProbe';
export type {
  ICloudInfrastructureAuditReport,
  IIndividualProviderAuditSnapshot,
  TInfrastructureProviderIdentifier,
  TProbeExecutionStatus,
} from './lib/infrastructure-auditor/schemas/CloudInfrastructureAuditReport.schema';

export { AuditSupabaseConnection } from './lib/supabase-auditor/AuditSupabaseConnection';
export { AuditSupabaseDumpSnapshot } from './lib/supabase-auditor/AuditSupabaseDumpSnapshot';
export { AuditSupabaseResources } from './lib/supabase-auditor/AuditSupabaseResources';
export { ProvisionInitialSupabaseDatabase } from './lib/supabase-auditor/ProvisionInitialSupabaseDatabase';
export { SUPABASE_EXPECTED_RESOURCES_CATALOG } from './lib/supabase-auditor/constants/SupabaseExpectedResourcesCatalog';
export type {
  ISqlConnectionDiagnostic,
  ISupabaseConnectionReport,
  ISupabaseHttpLayerDiagnostic,
  TSupabaseConnectionCheckStatus,
} from './lib/supabase-auditor/schemas/SupabaseConnectionReport.schema';
export type {
  IExpectedVsActualGapSummary,
  ISupabaseResourcesAuditReport,
  ITableGranularAuditSnapshot,
} from './lib/supabase-auditor/schemas/SupabaseResourcesAuditReport.schema';
export type {
  IFunctionDefinitionDump,
  ISanitizedTableDataDump,
  ISupabaseDumpSnapshotReport,
  ITablePolicyDumpEntry,
  ITriggerDefinitionDump,
} from './lib/supabase-auditor/schemas/SupabaseDumpSnapshotReport.schema';
export type {
  IProvisionedMigrationEntry,
  IProvisioningOptions,
  ISupabaseProvisioningReport,
  TProvisionedMigrationStatus,
  TProvisioningExecutionMode,
} from './lib/supabase-auditor/schemas/SupabaseProvisioningReport.schema';

export { ExecuteFinancialIngestionOrchestrator } from './lib/financial-tools/ExecuteFinancialIngestionOrchestrator';
