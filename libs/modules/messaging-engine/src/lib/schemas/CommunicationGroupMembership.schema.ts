/**
 * @file libs/modules/messaging-engine/src/lib/schemas/CommunicationGroupMembership.schema.ts
 * @section Messaging Contracts - Group Membership Schema (SSOT)
 * @description Contrato Zod inmutable para la vinculación entre ciudadanos y círculos de
 * comunicación, incluyendo moderación, pausas y representación delegada de voto, alineado
 * con `public.group_memberships_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Estados ontológicos posibles de una membresía grupal.
 */
export const MembershipStatusSchema = z
  .enum(['ACTIVE', 'PAUSED', 'LEFT_INACTIVE', 'BANNED_BY_MODERATION', 'REPRESENTED'])
  .describe('Estado actual de la identidad dentro del grupo.');

/**
 * Niveles de responsabilidad operativa en la moderación comunitaria.
 */
export const ModerationRoleSchema = z
  .enum(['STANDARD_MEMBER', 'COMMUNITY_MODERATOR', 'SENIOR_AUDITOR', 'FOUNDING_TRUSTEE'])
  .describe('Nivel de responsabilidad operativa asignado dentro del grupo.');

/**
 * Contrato maestro inmutable de la relación ciudadano-grupo.
 */
export const CommunicationGroupMembershipSchema = z
  .object({
    membershipIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID v4 del registro de membresía.'),
    groupIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID v4 del círculo de comunicación.'),
    citizenIdentifier: z.string().uuid().describe('Identificador UUID v4 del ciudadano miembro.'),
    currentStatusLiteral: MembershipStatusSchema.default('ACTIVE'),
    responsibilityRoleLiteral: ModerationRoleSchema.default('STANDARD_MEMBER'),
    delegatedMandataryIdentifier: z
      .string()
      .uuid()
      .nullable()
      .optional()
      .describe('UUID del mandatario que ejerce representación de voto delegada.'),
    isFavoritedByActorBoolean: z
      .boolean()
      .default(false)
      .describe('Indica si el ciudadano marcó el grupo como prioritario.'),
    joinedAtTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de ingreso al grupo.'),
    lastActivityTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de la última actividad registrada.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de membresía grupal.');

/** Tipo inmutable de membresía validada. */
export type ICommunicationGroupMembership = z.infer<typeof CommunicationGroupMembershipSchema>;
/** Tipo unión de estados de membresía. */
export type TMembershipStatus = z.infer<typeof MembershipStatusSchema>;
