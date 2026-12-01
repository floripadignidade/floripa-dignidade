/**
 * @file libs/modules/messaging-engine/src/lib/schemas/CommunicationGroup.schema.ts
 * @section Messaging Contracts - Communication Group Schema (SSOT)
 * @description Contrato Zod inmutable para la gestión de Círculos de Comunicación
 * territoriales e institucionales, alineado con `public.communication_groups_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Identificador nominal único universal para círculos de comunicación.
 */
export const GroupIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador UUID v4 del círculo de comunicación.')
  .brand<'CommunicationGroupIdentifier'>();

/** Tipo nominal de identificador de grupo. */
export type TGroupIdentifier = z.infer<typeof GroupIdentifierSchema>;

/**
 * Modelos de gobernanza e interacción permitidos en un grupo.
 */
export const GroupGovernanceModelSchema = z
  .enum(['BROADCAST_ONLY', 'MODERATED_DIALOGUE', 'OPEN_COLLABORATION'])
  .describe('Modelo de interacción y permisos de publicación del grupo.');

/**
 * Niveles de visibilidad pública y descubrimiento del grupo.
 */
export const GroupVisibilityModeSchema = z
  .enum(['PUBLIC_TRANSPARENCY', 'VERIFIED_ONLY', 'INSTITUTIONAL_PRIVATE'])
  .describe('Nivel de exposición pública del círculo de comunicación.');

/**
 * Metadatos agregados de participación e impacto del grupo.
 */
export const GroupParticipationMetadataSchema = z
  .object({
    totalMemberQuantity: z.number().int().nonnegative().default(0),
    isOfficialVerifiedBoolean: z.boolean().default(false),
    lastActivityTimestampISO: z.string().datetime().optional(),
  })
  .readonly()
  .default({});

/**
 * Contrato maestro inmutable para la creación y validación de círculos de comunicación.
 */
export const CommunicationGroupSchema = z
  .object({
    groupIdentifier: GroupIdentifierSchema,
    officialDisplayNameLiteral: z
      .string()
      .trim()
      .min(3, 'NOMBRE_DEMASIADO_CORTO')
      .max(120, 'NOMBRE_DEMASIADO_LARGO')
      .describe('Denominación visible oficial del círculo de comunicación.'),
    technicalSlugLiteral: z
      .string()
      .trim()
      .max(128)
      .regex(/^[a-z0-9-]+$/, 'FORMATO_SLUG_INVALIDO')
      .describe('Identificador técnico URL-safe único para enrutamiento.'),
    groupDescriptionLiteral: z
      .string()
      .trim()
      .max(500, 'DESCRIPCION_DEMASIADO_LARGA')
      .describe('Descripción funcional del propósito del círculo.'),
    organizationalOwnerIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID de la organización propietaria y moderadora.'),
    territorialFocusIdentifier: z
      .string()
      .trim()
      .min(1)
      .max(32)
      .optional()
      .describe('Código administrativo IBGE o territorial asociado opcional.'),
    governanceModelLiteral: GroupGovernanceModelSchema.default('MODERATED_DIALOGUE'),
    visibilityModeLiteral: GroupVisibilityModeSchema.default('VERIFIED_ONLY'),
    operationalStatusLiteral: z
      .enum(['ACTIVE', 'SUSPENDED', 'ARCHIVED'])
      .default('ACTIVE')
      .describe('Estado operativo bajo protocolo de eliminación lógica.'),
    participationMetadata: GroupParticipationMetadataSchema,
    occurrenceTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de creación del grupo.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de un círculo de comunicación.');

/** Tipo inmutable de grupo de comunicación validado. */
export type ICommunicationGroup = z.infer<typeof CommunicationGroupSchema>;
/** Tipo unión de modelo de gobernanza. */
export type TGroupGovernanceModel = z.infer<typeof GroupGovernanceModelSchema>;
/** Tipo unión de visibilidad de grupo. */
export type TGroupVisibilityMode = z.infer<typeof GroupVisibilityModeSchema>;
