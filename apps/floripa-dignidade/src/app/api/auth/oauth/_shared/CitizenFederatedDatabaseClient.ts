/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/_shared/CitizenFederatedDatabaseClient.ts
 * @section API Auth OAuth Gateway - Federated Identities PostgREST Client (Atom)
 * @description Cliente PostgREST Edge-compatible validado con Zod para consultar y vincular
 * identidades en `public.citizen_federated_identities` y sincronizar confianza en
 * `public.citizen_identities_ledger` con timeout SRE (`8_000 ms`).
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

import type {
  ICitizenLedgerQueryRow,
  ICitizenSupabaseConnection,
} from '../../_shared/CitizenIdentityDatabaseClient';
import type { TOAuthFederatedProviderIdentifier } from './OAuthProviderRegistry';

const FederatedLinkRowSchema = z
  .object({
    citizen_id: z.string().uuid(),
  })
  .readonly();

const CitizenLedgerByIdSchema = z
  .object({
    citizen_id: z.string().uuid(),
    assigned_authority_role: IdentityAccessRoleSchema,
    trust_weight_score: z.number().min(0.1).max(1.0),
    full_legal_name_literal: z.string().nullable().optional(),
  })
  .readonly();

const buildHeadersAction = (
  connectionSnapshot: ICitizenSupabaseConnection,
  preferHeaderLiteral?: string,
): Record<string, string> => ({
  'Content-Type': 'application/json',
  apikey: connectionSnapshot.serviceRoleKeySecret,
  Authorization: `Bearer ${connectionSnapshot.serviceRoleKeySecret}`,
  'X-Floripa-Correlation-ID': connectionSnapshot.correlationIdentifier,
  ...(preferHeaderLiteral !== undefined && { Prefer: preferHeaderLiteral }),
});

/** Busca si existe un vínculo previo `(provider_identifier, provider_subject_identifier)`. */
export const FindCitizenIdByFederatedLinkAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  providerIdentifier: TOAuthFederatedProviderIdentifier,
  providerSubjectIdentifier: string,
): Promise<string | null> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_federated_identities?provider_identifier=eq.${encodeURIComponent(providerIdentifier)}&provider_subject_identifier=eq.${encodeURIComponent(providerSubjectIdentifier)}&select=citizen_id&limit=1`;

  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'GET',
    headers: buildHeadersAction(connectionSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('FEDERATED_IDENTITY_LOOKUP_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  const parsedRows = z
    .array(FederatedLinkRowSchema)
    .safeParse((await responseSnapshot.json()) as unknown);

  if (!parsedRows.success) {
    throw new InternalSystemException('FEDERATED_IDENTITY_ROW_CORRUPT', {
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  return parsedRows.data[0]?.citizen_id ?? null;
};

/** Recupera un registro ciudadano completo por su `citizen_id` UUID. */
export const FindCitizenIdentityByIdAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  citizenIdentifier: string,
): Promise<ICitizenLedgerQueryRow | null> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_identities_ledger?citizen_id=eq.${encodeURIComponent(citizenIdentifier)}&select=citizen_id,assigned_authority_role,trust_weight_score,full_legal_name_literal&limit=1`;

  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'GET',
    headers: buildHeadersAction(connectionSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('CITIZEN_IDENTITY_BY_ID_LOOKUP_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  const parsedRows = z
    .array(CitizenLedgerByIdSchema)
    .safeParse((await responseSnapshot.json()) as unknown);

  if (!parsedRows.success) {
    throw new InternalSystemException('CITIZEN_IDENTITY_BY_ID_ROW_CORRUPT', {
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }

  return parsedRows.data[0] ?? null;
};

/** Crea vínculo federado idempotente en `public.citizen_federated_identities`. */
export const InsertFederatedIdentityLinkAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  linkPayloadSnapshot: Readonly<{
    citizen_id: string;
    provider_identifier: TOAuthFederatedProviderIdentifier;
    provider_subject_identifier: string;
    provider_email_literal: string | null;
  }>,
): Promise<void> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_federated_identities?on_conflict=provider_identifier,provider_subject_identifier`;

  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'POST',
    headers: buildHeadersAction(connectionSnapshot, 'return=minimal, resolution=merge-duplicates'),
    body: JSON.stringify(linkPayloadSnapshot),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('FEDERATED_IDENTITY_LINK_INSERT_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }
};

/** Eleva peso y verificación legal cuando el proveedor cívico aporta mayor certidumbre. */
export const UpgradeCitizenTrustScoreAction = async (
  connectionSnapshot: ICitizenSupabaseConnection,
  citizenIdentifier: string,
  trustWeightScoreNumeric: number,
  isVerifiedHumanBoolean: boolean,
): Promise<void> => {
  const targetUrlLiteral = `${connectionSnapshot.supabaseUrlLiteral}/rest/v1/citizen_identities_ledger?citizen_id=eq.${encodeURIComponent(citizenIdentifier)}`;

  const responseSnapshot = await fetch(targetUrlLiteral, {
    method: 'PATCH',
    headers: buildHeadersAction(connectionSnapshot, 'return=minimal'),
    body: JSON.stringify({
      trust_weight_score: trustWeightScoreNumeric,
      is_verified_human: isVerifiedHumanBoolean,
      sync_correlation_id: connectionSnapshot.correlationIdentifier,
    }),
    signal: AbortSignal.timeout(8_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('CITIZEN_TRUST_UPGRADE_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
      correlationIdentifier: connectionSnapshot.correlationIdentifier,
    });
  }
};
