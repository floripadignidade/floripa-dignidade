/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/InsertPendingSubscriberRecord.ts
 * @section Newsletter Persistence - PostgREST Subscriber Insert (Atom)
 * @description Átomo encargado de la inserción física HTTP `POST` en
 * `public.newsletter_subscribers` con resolución idempotente ante `409 Conflict`,
 * `keepalive: true`, timeout SRE (`8_000 ms`) y cabecera `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import {
  ResolveExistingSubscriberConflict,
  type TPendingSubscriptionOutcome,
} from './ResolveExistingSubscriberConflict';

const PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8000;
const SUBSCRIBERS_TABLE_NAME_LITERAL = 'newsletter_subscribers';

/**
 * Parámetros validados e inmutables para ejecutar el alta pendiente en PostgREST.
 */
export interface IInsertPendingSubscriberParameters {
  readonly supabaseBaseUrlLiteral: string;
  readonly serviceRoleKeySecret: string;
  readonly emailAddressLiteral: string;
  readonly verificationTokenLiteral: string;
  readonly localeIdentifierLiteral: string;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const normalizeInsertErrorAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const isTimeoutErrorBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'TimeoutError' || caughtExecutionError.name === 'AbortError');

  if (isTimeoutErrorBoolean) {
    return MapHttpErrorToException(504, 'SUPABASE_PERSISTENCE_TIMEOUT', {
      targetTableLiteral: SUBSCRIBERS_TABLE_NAME_LITERAL,
      timeoutInMillisecondsQuantity: PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY,
      correlationIdentifier,
    });
  }

  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return MapHttpErrorToException(500, 'FALLO_FISICO_PERSISTENCIA_NEWSLETTER', {
    originalErrorLiteral: errorDescriptionLiteral,
    targetTableLiteral: SUBSCRIBERS_TABLE_NAME_LITERAL,
    correlationIdentifier,
  });
};

/**
 * Inserta un suscriptor pendiente o resuelve de manera idempotente conflictos `409`.
 *
 * @param parametersSnapshot - Credenciales validadas y campos purificados del suscriptor.
 * @returns {Promise<TPendingSubscriptionOutcome>} Resultado (`CREATED`, `REFRESHED_PENDING`, `ALREADY_ACTIVE`).
 */
export const InsertPendingSubscriberRecord = async (
  parametersSnapshot: IInsertPendingSubscriberParameters,
): Promise<TPendingSubscriptionOutcome> => {
  const {
    supabaseBaseUrlLiteral,
    serviceRoleKeySecret,
    emailAddressLiteral,
    verificationTokenLiteral,
    localeIdentifierLiteral,
    correlationIdentifier,
  } = parametersSnapshot;

  const normalizedBaseUrlLiteral = supabaseBaseUrlLiteral.trim().replace(/\/+$/, '');
  const targetEndpointLiteral = `${normalizedBaseUrlLiteral}/rest/v1/${SUBSCRIBERS_TABLE_NAME_LITERAL}`;

  try {
    const outgoingResponse = await fetch(targetEndpointLiteral, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKeySecret,
        Authorization: `Bearer ${serviceRoleKeySecret}`,
        Prefer: 'return=minimal',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: JSON.stringify({
        email_address: emailAddressLiteral,
        verification_token: verificationTokenLiteral,
        preferred_locale: localeIdentifierLiteral,
        correlation_id: correlationIdentifier,
        status: 'PENDING_VERIFICATION',
        created_at: new Date().toISOString(),
      }),
      keepalive: true,
      signal: AbortSignal.timeout(PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    });

    if (outgoingResponse.ok) {
      return 'CREATED';
    }

    if (outgoingResponse.status === 409) {
      return await ResolveExistingSubscriberConflict({
        normalizedBaseUrlLiteral,
        serviceRoleKeySecret,
        emailAddressLiteral,
        verificationTokenLiteral,
        localeIdentifierLiteral,
        correlationIdentifier,
      });
    }

    throw MapHttpErrorToException(outgoingResponse.status, 'SUPABASE_PROVIDER_REJECTION', {
      httpStatusNumeric: outgoingResponse.status,
      targetTableLiteral: SUBSCRIBERS_TABLE_NAME_LITERAL,
      correlationIdentifier,
    });
  } catch (caughtExecutionError: unknown) {
    throw normalizeInsertErrorAction(caughtExecutionError, correlationIdentifier);
  }
};
