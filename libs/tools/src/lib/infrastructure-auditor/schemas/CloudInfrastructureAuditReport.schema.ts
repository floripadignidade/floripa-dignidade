/**
 * @file libs/tools/src/lib/infrastructure-auditor/schemas/CloudInfrastructureAuditReport.schema.ts
 * @section Tools & Infrastructure - Cloud Infrastructure Audit Report Contract
 * @description Única Fuente de Verdad (SSOT) para el contrato de auditoría de
 * infraestructura cloud (Postgres, Supabase REST/S3, Resend, Groq, OpenRouter,
 * Google Gemini, Hugging Face y Meta WhatsApp).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Calidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

export const CloudInfrastructureAuditReportIdentifierSchema = z
  .string()
  .uuid({ message: 'EL_IDENTIFICADOR_DEL_REPORTE_DEBE_SER_UUID_VALIDO' })
  .brand<'CloudInfrastructureAuditReportIdentifier'>();

export type TCloudInfrastructureAuditReportIdentifier = z.infer<
  typeof CloudInfrastructureAuditReportIdentifierSchema
>;

export const InfrastructureProviderIdentifierSchema = z
  .enum([
    'DATABASE_POSTGRES_RELATIONAL',
    'SUPABASE_REST_DATA_LAKE',
    'SUPABASE_STORAGE_S3_GATEWAY',
    'RESEND_TRANSACTIONAL_EMAIL',
    'GROQ_COGNITIVE_INFERENCE',
    'OPENROUTER_COGNITIVE_INFERENCE',
    'GOOGLE_GEMINI_COGNITIVE_INFERENCE',
    'HUGGING_FACE_COGNITIVE_INFERENCE',
    'META_WHATSAPP_COMMUNICATION_GATEWAY',
  ])
  .describe('Identificador institucional del servicio o proveedor cloud bajo prueba.');

export type TInfrastructureProviderIdentifier = z.infer<
  typeof InfrastructureProviderIdentifierSchema
>;

export const ProbeExecutionStatusSchema = z
  .enum([
    'NOMINAL_OPERATIONAL',
    'DEGRADED_LATENCY',
    'UNREACHABLE_FAILURE',
    'AUTHENTICATION_REJECTED',
    'UNCONFIGURED_CREDENTIALS',
  ])
  .describe('Veredicto técnico del estado de respuesta de la sonda de infraestructura.');

export type TProbeExecutionStatus = z.infer<typeof ProbeExecutionStatusSchema>;

export const IndividualProviderAuditSnapshotSchema = z
  .object({
    providerIdentifier: InfrastructureProviderIdentifierSchema,
    probeStatusLiteral: ProbeExecutionStatusSchema,
    executionLatencyInMillisecondsQuantity: z
      .number()
      .nonnegative({ message: 'LA_LATENCIA_DEBE_SER_UN_VALOR_POSITIVO' })
      .describe('Tiempo medido físicamente en milisegundos para completar la verificación.'),
    statusDescriptionLiteral: z
      .string()
      .min(1, { message: 'LA_DESCRIPCION_DE_ESTADO_NO_PUEDE_ESTAR_VACIA' }),
    endpointTargetLiteral: z
      .string()
      .describe('URL o referencia del endpoint consultado durante la prueba.'),
    hasValidSecretFormatBoolean: z
      .boolean()
      .describe('Certificación de que el secreto cumple con las restricciones de formato en Zod.'),
    diagnosticErrorLiteral: z.string().optional(),
  })
  .readonly();

export type IIndividualProviderAuditSnapshot = z.infer<
  typeof IndividualProviderAuditSnapshotSchema
>;

export const CloudInfrastructureAuditReportSchema = z
  .object({
    reportIdentifier: CloudInfrastructureAuditReportIdentifierSchema,
    auditTimestampISO: z
      .string()
      .datetime({ message: 'FORMATO_DE_TIMESTAMP_DE_AUDITORIA_INVALIDO' }),
    executionDurationInMillisecondsQuantity: z
      .number()
      .nonnegative({ message: 'LA_DURACION_TOTAL_DEBE_SER_POSITIVA' }),
    isInfrastructureFullyOperationalBoolean: z
      .boolean()
      .describe('Verdadero si el 100% de los servicios auditados están operativos.'),
    totalTestedProvidersQuantity: z
      .number()
      .int()
      .positive({ message: 'EL_TOTAL_DE_SERVICIOS_DEBE_SER_MAYOR_A_CERO' }),
    healthyProvidersCountQuantity: z.number().int().nonnegative(),
    compromisedProvidersCountQuantity: z.number().int().nonnegative(),
    providersAuditCollection: z
      .array(IndividualProviderAuditSnapshotSchema)
      .min(1, { message: 'LA_COLECCION_DE_DIAGNOSTICOS_NO_PUEDE_ESTAR_VACIA' }),
    correlationIdentifier: z
      .string()
      .uuid({ message: 'EL_IDENTIFICADOR_DE_CORRELACION_DEBE_SER_UUID' }),
    executionEnvironmentLiteral: z.enum(['development', 'production', 'test']),
  })
  .readonly();

export type ICloudInfrastructureAuditReport = z.infer<typeof CloudInfrastructureAuditReportSchema>;
