/**
 * @file apps/content-manager-system/src/infrastructure/telemetry/schemas/CmsTelemetryViewer.schema.ts
 * @section CMS SRE Console Contracts - Governance Metrics & Telemetry Viewer Schemas
 * @description Define los contratos Zod inmutables para las métricas agregadas de
 * colecciones del CMS y las consultas paginadas sobre `public.system_telemetry_logs`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/** Tamaño de página acotado para el visor forense SRE en el CMS. */
export const CMS_TELEMETRY_PAGE_SIZE_QUANTITY = 20;

/**
 * @name CmsGovernanceMetricsSchema
 * @description Conteo agregado de entidades gestionadas, identidades y acervo S3.
 */
export const CmsGovernanceMetricsSchema = z
  .object({
    organizationsCountQuantity: z.number().int().nonnegative(),
    citizenUsersCountQuantity: z.number().int().nonnegative(),
    mediaVaultCountQuantity: z.number().int().nonnegative(),
    collectedAtTimestampISO: z.string().datetime({ offset: true }),
    isPartialFallbackBoolean: z.boolean(),
  })
  .readonly();

export type ICmsGovernanceMetricsSnapshot = z.infer<typeof CmsGovernanceMetricsSchema>;

/**
 * @name CmsTelemetrySeverityFilterSchema
 * @description Opciones válidas de filtrado por severidad en la consola SRE.
 */
export const CmsTelemetrySeverityFilterSchema = z.enum(['ALL', 'CRITICAL', 'ERROR', 'WARNING']);

export type TCmsTelemetrySeverityFilter = z.infer<typeof CmsTelemetrySeverityFilterSchema>;

/**
 * @name CmsTelemetryQueryParametersSchema
 * @description Parámetros validados de consulta y paginación acotada para `GET /api/sre/telemetry`.
 */
export const CmsTelemetryQueryParametersSchema = z
  .object({
    severityFilterLiteral: CmsTelemetrySeverityFilterSchema.default('ALL'),
    pageNumberQuantity: z.coerce.number().int().min(1).max(250).default(1),
    pageSizeQuantity: z.coerce
      .number()
      .int()
      .min(1)
      .max(CMS_TELEMETRY_PAGE_SIZE_QUANTITY)
      .default(CMS_TELEMETRY_PAGE_SIZE_QUANTITY),
  })
  .readonly();

export type ICmsTelemetryQueryParameters = z.infer<typeof CmsTelemetryQueryParametersSchema>;

/**
 * @name CmsTelemetryLogEntrySchema
 * @description Registro individual sanitizado de `public.system_telemetry_logs` para UI administrativa.
 */
export const CmsTelemetryLogEntrySchema = z
  .object({
    logIdentifier: z.string().uuid(),
    occurrenceTimestampISO: z.string().min(1),
    severityLevelLiteral: z.enum(['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL']),
    moduleIdentifierLiteral: z.string().min(1),
    operationCodeLiteral: z.string().min(1),
    correlationIdentifier: z.string().min(1),
    messageContentLiteral: z.string(),
    semanticIntentTag: z.string().nullable(),
    executionLatencyInMillisecondsQuantity: z.number().finite().nonnegative().nullable(),
    isEncryptedPayloadBoolean: z.boolean(),
    sanitizedContextMetadataSnapshot: z.record(z.string(), z.unknown()).readonly().nullable(),
  })
  .readonly();

export type ICmsTelemetryLogEntry = z.infer<typeof CmsTelemetryLogEntrySchema>;

/**
 * @name CmsTelemetryLogsPageSchema
 * @description Respuesta paginada e inmutable para el visor forense de telemetría SRE.
 */
export const CmsTelemetryLogsPageSchema = z
  .object({
    itemsCollection: z.array(CmsTelemetryLogEntrySchema).readonly(),
    totalItemsQuantity: z.number().int().nonnegative(),
    pageNumberQuantity: z.number().int().min(1),
    pageSizeQuantity: z.number().int().min(1).max(CMS_TELEMETRY_PAGE_SIZE_QUANTITY),
    totalPagesQuantity: z.number().int().min(1),
    severityFilterLiteral: CmsTelemetrySeverityFilterSchema,
    fetchedAtTimestampISO: z.string().datetime({ offset: true }),
    isDegradedFallbackBoolean: z.boolean(),
  })
  .readonly();

export type ICmsTelemetryLogsPage = z.infer<typeof CmsTelemetryLogsPageSchema>;
