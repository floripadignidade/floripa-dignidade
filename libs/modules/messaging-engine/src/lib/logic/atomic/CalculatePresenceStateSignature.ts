/**
 * @file libs/modules/messaging-engine/src/lib/logic/atomic/CalculatePresenceStateSignature.ts
 * @section Messaging Logic - Presence State Signature Generator (Atom)
 * @description Átomo de lógica pura encargado de generar una firma determinista y sellada
 * nominalmente a partir del estado de presencia ciudadana, garantizando idempotencia en
 * memoria cliente para suprimir sincronizaciones redundantes.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Eficiencia y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  AvailabilityStatusSchema,
  type TAvailabilityStatus,
} from '../../schemas/UserPresence.schema';

/**
 * Contrato Zod con marca nominal para firmas deterministas de presencia.
 */
export const PresenceStateSignatureSchema = z
  .string()
  .trim()
  .min(1, { message: 'LA_FIRMA_DE_ESTADO_DE_PRESENCIA_NO_PUEDE_ESTAR_VACIA' })
  .brand<'PresenceStateSignature'>();

/** Tipo nominal inmutable de firma de presencia. */
export type TPresenceStateSignature = z.infer<typeof PresenceStateSignatureSchema>;

/**
 * Contrato estructural inmutable del snapshot utilizado para calcular la firma.
 */
export const PresenceStateSnapshotSchema = z
  .object({
    availabilityStatusLiteral: AvailabilityStatusSchema.optional(),
    customStatusMessageLiteral: z.string().optional(),
    pushSubscriptionTokenSecret: z.string().optional(),
    status: AvailabilityStatusSchema.optional(),
    customMessage: z.string().optional(),
    pushToken: z.string().optional(),
  })
  .readonly();

/**
 * Contrato inmutable de entrada para cálculo determinista de firma de presencia.
 */
export interface IPresenceStateSnapshot {
  readonly availabilityStatusLiteral?: TAvailabilityStatus | undefined;
  readonly customStatusMessageLiteral?: string | undefined;
  readonly pushSubscriptionTokenSecret?: string | undefined;
  /** @deprecated Utilizar `availabilityStatusLiteral`. */
  readonly status?: TAvailabilityStatus | undefined;
  /** @deprecated Utilizar `customStatusMessageLiteral`. */
  readonly customMessage?: string | undefined;
  /** @deprecated Utilizar `pushSubscriptionTokenSecret`. */
  readonly pushToken?: string | undefined;
}

/**
 * @deprecated Utilizar canónicamente `IPresenceStateSnapshot`.
 */
export type IPresenceSovereignSnapshot = IPresenceStateSnapshot;

/**
 * Genera una firma determinista e inmutable para detectar cambios reales de presencia.
 *
 * @param presenceSnapshot - Snapshot de disponibilidad, mensaje y token de notificaciones.
 * @returns {TPresenceStateSignature} Firma serializada tipada nominalmente.
 */
export const CalculatePresenceStateSignature = (
  presenceSnapshot: IPresenceStateSnapshot,
): TPresenceStateSignature => {
  const validationResultSnapshot = PresenceStateSnapshotSchema.safeParse(presenceSnapshot);
  const sanitizedSnapshot = validationResultSnapshot.success
    ? validationResultSnapshot.data
    : presenceSnapshot;

  const resolvedStatusLiteral: TAvailabilityStatus =
    sanitizedSnapshot.availabilityStatusLiteral ?? sanitizedSnapshot.status ?? 'OFFLINE';

  const rawMessageLiteral: string =
    sanitizedSnapshot.customStatusMessageLiteral ?? sanitizedSnapshot.customMessage ?? '';

  const resolvedMessageLiteral: string = rawMessageLiteral.trim();
  const resolvedTokenLiteral: string =
    sanitizedSnapshot.pushSubscriptionTokenSecret ?? sanitizedSnapshot.pushToken ?? 'NONE';

  const serializedSignatureLiteral = JSON.stringify({
    status: resolvedStatusLiteral,
    message: resolvedMessageLiteral,
    token: resolvedTokenLiteral,
  });

  return PresenceStateSignatureSchema.parse(serializedSignatureLiteral);
};

/**
 * @deprecated Utilizar canónicamente `CalculatePresenceStateSignature`. Alias transicional hasta Bloque 3/3.
 */
export const CalculatePresenceSovereignSignature = CalculatePresenceStateSignature;
