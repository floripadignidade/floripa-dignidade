/**
 * @file apps/floripa-dignidade/src/app/api/auth/session/schemas/PortalSessionGateway.schema.ts
 * @section API Auth Gateway - Portal Session Contracts
 * @description Contratos Zod inmutables para los endpoints de sesión ciudadana del portal
 * (`/api/auth/session` y `/api/auth/logout`). Impide la auto-declaración de roles
 * privilegiados desde el cliente exigiendo desafío criptográfico para elevación
 * administrativa y garantiza respuestas públicas libres de PII conforme a LGPD e ISO 27001.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  PortalSessionSnapshotSchema,
} from '@floripa-dignidade/contracts';

/** Cota estricta UTF-8 (4 KiB) anti-DoS para cuerpos JSON de sesión en Edge Runtime. */
export const MAXIMUM_PORTAL_SESSION_BODY_BYTES_QUANTITY = 4_096;

const AnonymousCitizenSessionRequestBaseSchema = z
  .object({
    sessionModeLiteral: z.literal('ANONYMOUS_CITIZEN'),
    correlationIdentifier: z.string().trim().uuid().optional(),
  })
  .strict();

const AdministrativeChallengeSessionRequestBaseSchema = z
  .object({
    sessionModeLiteral: z.literal('ADMINISTRATIVE_CHALLENGE'),
    administrativeSecurityTokenLiteral: z
      .string()
      .trim()
      .min(32, { message: 'SECURITY_TOKEN_INSUFFICIENT_ENTROPY' })
      .max(256, { message: 'SECURITY_TOKEN_EXCEEDS_MAXIMUM_LENGTH' }),
    correlationIdentifier: z.string().trim().uuid().optional(),
  })
  .strict();

/**
 * @name AnonymousCitizenSessionRequestSchema
 * @description Solicitud explícita para inicializar una sesión ciudadana anónima (`0.1`).
 */
export const AnonymousCitizenSessionRequestSchema =
  AnonymousCitizenSessionRequestBaseSchema.readonly().describe(
    'Solicitud explícita para emisión de sesión ciudadana anónima.',
  );

/**
 * @name AdministrativeChallengeSessionRequestSchema
 * @description Solicitud de elevación administrativa verificada contra `EMERGENCY_SECURITY_TOKEN`.
 */
export const AdministrativeChallengeSessionRequestSchema =
  AdministrativeChallengeSessionRequestBaseSchema.readonly().describe(
    'Solicitud de elevación administrativa mediante desafío criptográfico en servidor.',
  );

/**
 * @name PortalSessionIssueRequestSchema
 * @description Unión discriminada inmutable que restringe la creación de sesión a modos auditados.
 */
export const PortalSessionIssueRequestSchema = z
  .discriminatedUnion('sessionModeLiteral', [
    AnonymousCitizenSessionRequestBaseSchema,
    AdministrativeChallengeSessionRequestBaseSchema,
  ])
  .readonly()
  .describe('Contrato discriminado para emisión de cookies HttpOnly de sesión del portal.');

export type TPortalSessionIssueRequest = z.infer<typeof PortalSessionIssueRequestSchema>;

/**
 * @name PortalSessionGatewayResponseSchema
 * @description Respuesta pública sin PII emitida por `GET` y `POST /api/auth/session`.
 */
export const PortalSessionGatewayResponseSchema = z
  .object({
    isOperationSuccessfulBoolean: z.boolean(),
    isAuthenticatedBoolean: z.boolean(),
    assignedAuthorityRoleLiteral: IdentityAccessRoleSchema,
    sessionSnapshot: PortalSessionSnapshotSchema,
    trackingIdentifier: z.string().trim().uuid(),
    occurrenceTimestampISO: z.string().datetime(),
  })
  .readonly()
  .describe('Respuesta pública sin PII de estado y claims no sensibles de sesión.');

export type IPortalSessionGatewayResponse = z.infer<typeof PortalSessionGatewayResponseSchema>;

/**
 * @name PortalLogoutGatewayResponseSchema
 * @description Respuesta de invalidación determinista de cookie emitida por `POST /api/auth/logout`.
 */
export const PortalLogoutGatewayResponseSchema = z
  .object({
    isOperationSuccessfulBoolean: z.literal(true),
    isSessionTerminatedBoolean: z.literal(true),
    defaultFallbackRoleLiteral: z.literal(IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS),
    trackingIdentifier: z.string().trim().uuid(),
    occurrenceTimestampISO: z.string().datetime(),
  })
  .readonly()
  .describe('Respuesta pública de cierre e invalidación determinista de sesión ciudadana.');

export type IPortalLogoutGatewayResponse = z.infer<typeof PortalLogoutGatewayResponseSchema>;
