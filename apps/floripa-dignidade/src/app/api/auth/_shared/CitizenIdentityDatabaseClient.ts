/**
 * @file apps/floripa-dignidade/src/app/api/auth/_shared/CitizenIdentityDatabaseClient.ts
 * @section API Auth Gateway - PostgREST Citizen Identity & Credentials Client (Atom)
 * @description Cliente PostgREST Edge-compatible validado con Zod para consultar y persistir
 * registros en `public.citizen_identities_ledger` y `public.citizen_auth_credentials` con
 * timeout SRE (`8_000 ms`), codificación URI y trazabilidad `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { IdentityAccessRoleSchema } from '@floripa-dignidade/contracts';
import { InternalSystemException } from '@floripa-dignidade/exceptions';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

export interface ICitizenSupabaseConnection {
  readonly supabaseUrlLiteral: string;
  readonly serviceRoleKeySecret: string;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const CitizenLedgerQueryRowSchema = z
  .object({
    citizen_id: z.string().uuid(),
    assigned_authority_role: IdentityAccessRoleSchema,
    trust_weight_score: z.number().min(0.1).max(1.0),
    full_legal_name_literal: z.string().nullable().optional(),
  })
  .readonly();

export type ICitizenLedgerQueryRow = z.infer<typeof CitizenLedgerQueryRowSchema>;

const CitizenCredentialQueryRowSchema = z
  .object({
    password_hash_literal: z.string().min(1),
    password_salt_literal: z.string().min(1),
    hash_algorithm_literal: z.string().min(1),
    failed_login_attempts_count: z.number().int().nonnegative(),
    locked_until_timestamp_iso: z.string().nullable(),
  })
  .readonly();

export type ICitizenCredentialQueryRow = z.infer<typeof CitizenCredentialQueryRowSchema>;

const buildPostgrestHeadersAction = (
  connectionSnapshot: ICitizenSupabaseConnection,
  preferHeaderLiteral?: string,
): Record<string, string> => ({
  'Content-Type': 'application/json',
  apikey: connectionSnapshot.serviceRoleKeySecret,
  Authorization: `Bearer ${connectionSnapshot.serviceRoleKeySecret}`,
  'X-Floripa-Correlation-ID': connectionSnapshot.correlationIdentifier,
  ...(preferHeaderLiteral !== undefined && { Prefer: preferHeaderLiteral }),
});

/** Consulta una identidad ciudadana por correo electrónico normalizado. */
export const FindCitizenIdentityByEmailAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  emailAddressLiteral: string,
): Promise<ICitizenLedgerQueryRow | null> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_identities_ledger?email_address_literal=eq.${encodeURIComponent(emailAddressLiteral)}&select=citizen_id,assigned_authority_role,trust_weight_score,full_legal_name_literal&limit=1`;

  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'GET',
    headers: buildPostgrestHeadersAction(connectionSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('CITIZEN_IDENTITY_LOOKUP_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  const parsedCollection = z
    .array(CitizenLedgerQueryRowSchema)
    .safeParse((await responseSnapshot.json()) as unknown);

  if (!parsedCollection.success) {
    throw new InternalSystemException('CITIZEN_IDENTITY_ROW_CORRUPT', {
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  return parsedCollection.data[0] ?? null;
};

/** Consulta credenciales locales asociadas a un `citizen_id` UUID. */
export const FindCitizenCredentialByIdAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  citizenIdentifier: string,
): Promise<ICitizenCredentialQueryRow | null> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_auth_credentials?citizen_id=eq.${encodeURIComponent(citizenIdentifier)}&select=password_hash_literal,password_salt_literal,hash_algorithm_literal,failed_login_attempts_count,locked_until_timestamp_iso&limit=1`;

  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'GET',
    headers: buildPostgrestHeadersAction(connectionSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('CITIZEN_CREDENTIAL_LOOKUP_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  const parsedCollection = z
    .array(CitizenCredentialQueryRowSchema)
    .safeParse((await responseSnapshot.json()) as unknown);

  if (!parsedCollection.success) {
    throw new InternalSystemException('CITIZEN_CREDENTIAL_ROW_CORRUPT', {
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  return parsedCollection.data[0] ?? null;
};

/** Inserta un nuevo ciudadano en `public.citizen_identities_ledger`. */
export const InsertCitizenIdentityLedgerAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  ledgerPayloadSnapshot: Readonly<{
    citizen_id: string;
    sync_correlation_id: string;
    trust_weight_score: number;
    is_verified_human: boolean;
    assigned_authority_role: string;
    full_legal_name_literal: string | null;
    email_address_literal: string;
  }>,
): Promise<void> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_identities_ledger`;
  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'POST',
    headers: buildPostgrestHeadersAction(connectionSnapshot, 'return=minimal'),
    body: JSON.stringify(ledgerPayloadSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('CITIZEN_IDENTITY_INSERT_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }
};

/** Inserta credenciales PBKDF2 en `public.citizen_auth_credentials`. */
export const InsertCitizenAuthCredentialsAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  credentialPayloadSnapshot: Readonly<{
    citizen_id: string;
    password_hash_literal: string;
    password_salt_literal: string;
    hash_algorithm_literal: string;
    failed_login_attempts_count: number;
    locked_until_timestamp_iso: null;
  }>,
): Promise<void> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_auth_credentials`;
  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'POST',
    headers: buildPostgrestHeadersAction(connectionSnapshot, 'return=minimal'),
    body: JSON.stringify(credentialPayloadSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('CITIZEN_CREDENTIALS_INSERT_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }
};

/** Reversión compensatoria ante falla al insertar credenciales tras crear identidad. */
export const RollbackCitizenIdentityLedgerAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  citizenIdentifier: string,
): Promise<void> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_identities_ledger?citizen_id=eq.${encodeURIComponent(citizenIdentifier)}`;
  try {
    await fetch(targetUrlLiteral, {
      method: 'DELETE',
      headers: buildPostgrestHeadersAction(connectionSnapshot, 'return=minimal'),
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // Reversión silenciosa de mejor esfuerzo tras fallo principal ya reportado.
  }
};
