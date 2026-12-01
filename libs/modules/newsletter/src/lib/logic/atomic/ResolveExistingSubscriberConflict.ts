/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/ResolveExistingSubscriberConflict.ts
 * @section Newsletter Persistence - Conflict Resolution Helper (Atom)
 * @description Átomo encargado de resolver conflictos HTTP `409` en
 * `public.newsletter_subscribers` de forma idempotente y segura frente a enumeración:
 * rota el token para suscriptores `PENDING_VERIFICATION` o `UNSUBSCRIBED`, y omite
 * reenvío si la suscripción ya está `ACTIVE`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001 / LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

export type TPendingSubscriptionOutcome = 'CREATED' | 'REFRESHED_PENDING' | 'ALREADY_ACTIVE';

const PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8000;
const SUBSCRIBERS_TABLE_NAME_LITERAL = 'newsletter_subscribers';

const ExistingSubscriberStatusRowSchema = z
  .object({
    status: z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'UNSUBSCRIBED']),
  })
  .readonly();

export interface IResolveSubscriberConflictParameters {
  readonly normalizedBaseUrlLiteral: string;
  readonly serviceRoleKeySecret: string;
  readonly emailAddressLiteral: string;
  readonly verificationTokenLiteral: string;
  readonly localeIdentifierLiteral: string;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const buildRestHeaders = (serviceRoleKeySecret: string): Readonly<Record<string, string>> => ({
  'Content-Type': 'application/json',
  apikey: serviceRoleKeySecret,
  Authorization: `Bearer ${serviceRoleKeySecret}`,
  Prefer: 'return=minimal',
});

/**
 * Consulta el estado actual de un correo existente tras HTTP `409` y rota el token si procede.
 */
export const ResolveExistingSubscriberConflict = async (
  parametersSnapshot: IResolveSubscriberConflictParameters,
): Promise<TPendingSubscriptionOutcome> => {
  const {
    normalizedBaseUrlLiteral,
    serviceRoleKeySecret,
    emailAddressLiteral,
    verificationTokenLiteral,
    localeIdentifierLiteral,
    correlationIdentifier,
  } = parametersSnapshot;

  const encodedEmailLiteral = encodeURIComponent(emailAddressLiteral);
  const headersSnapshot = {
    ...buildRestHeaders(serviceRoleKeySecret),
    'X-Floripa-Correlation-ID': correlationIdentifier,
  };

  const lookupResponse = await fetch(
    `${normalizedBaseUrlLiteral}/rest/v1/${SUBSCRIBERS_TABLE_NAME_LITERAL}` +
      `?email_address=eq.${encodedEmailLiteral}&select=status`,
    {
      method: 'GET',
      headers: headersSnapshot,
      signal: AbortSignal.timeout(PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    },
  );

  if (!lookupResponse.ok) {
    throw MapHttpErrorToException(lookupResponse.status, 'SUPABASE_CONFLICT_LOOKUP_FAILED', {
      httpStatusNumeric: lookupResponse.status,
      correlationIdentifier,
    });
  }

  const rowsPayload: unknown = await lookupResponse.json();
  const parsedRowResult = Array.isArray(rowsPayload)
    ? ExistingSubscriberStatusRowSchema.safeParse(rowsPayload[0])
    : { success: false as const };

  if (!parsedRowResult.success) {
    throw MapHttpErrorToException(409, 'SUPABASE_PROVIDER_REJECTION', {
      httpStatusNumeric: 409,
      targetTableLiteral: SUBSCRIBERS_TABLE_NAME_LITERAL,
      correlationIdentifier,
    });
  }

  const currentStatusLiteral = parsedRowResult.data.status;
  if (currentStatusLiteral === 'ACTIVE') {
    return 'ALREADY_ACTIVE';
  }

  const refreshResponse = await fetch(
    `${normalizedBaseUrlLiteral}/rest/v1/${SUBSCRIBERS_TABLE_NAME_LITERAL}` +
      `?email_address=eq.${encodedEmailLiteral}&status=eq.${encodeURIComponent(currentStatusLiteral)}`,
    {
      method: 'PATCH',
      headers: headersSnapshot,
      body: JSON.stringify({
        verification_token: verificationTokenLiteral,
        preferred_locale: localeIdentifierLiteral,
        correlation_id: correlationIdentifier,
        status: 'PENDING_VERIFICATION',
        verified_at: null,
      }),
      keepalive: true,
      signal: AbortSignal.timeout(PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    },
  );

  if (!refreshResponse.ok) {
    throw MapHttpErrorToException(refreshResponse.status, 'SUPABASE_PENDING_REFRESH_REJECTED', {
      httpStatusNumeric: refreshResponse.status,
      correlationIdentifier,
    });
  }

  return 'REFRESHED_PENDING';
};
