/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/_shared/ResolveOrProvisionFederatedCitizen.ts
 * @section API Auth OAuth Gateway - Federated Citizen Provisioner (Atom)
 * @description Resuelve identidades ciudadanas existentes por vínculo federado o correo
 * electrónico, eleva el puntaje de confianza si el proveedor aporta mayor certeza
 * (ej. gov.br Ouro) o provisiona una nueva identidad en `citizen_identities_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  type TIdentityAccessRole,
} from '@floripa-dignidade/contracts';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import {
  FindCitizenIdentityByEmailAction,
  InsertCitizenIdentityLedgerAction,
} from '../../_shared/CitizenIdentityDatabaseClient';
import {
  FindCitizenIdByFederatedLinkAction,
  FindCitizenIdentityByIdAction,
  InsertFederatedIdentityLinkAction,
  UpgradeCitizenTrustScoreAction,
} from './CitizenFederatedDatabaseClient';
import type { IVerifiedOAuthUserProfile } from './OAuthProviderExchange';
import type { TOAuthFederatedProviderIdentifier } from './OAuthProviderRegistry';

export interface IFederatedConnectionSnapshot {
  readonly supabaseUrlLiteral: string;
  readonly serviceRoleKeySecret: string;
  readonly correlationIdentifier: CorrelationIdentifier;
}

export interface IResolvedFederatedCitizenOutcome {
  readonly citizenIdentifier: string;
  readonly assignedAuthorityRoleLiteral: TIdentityAccessRole;
  readonly trustWeightScoreNumeric: number;
  readonly fullLegalNameLiteral: string | null;
}

const resolveExistingLinkedCitizenAction = async (
  connectionSnapshot: IFederatedConnectionSnapshot,
  providerIdentifier: TOAuthFederatedProviderIdentifier,
  verifiedProfile: IVerifiedOAuthUserProfile,
): Promise<IResolvedFederatedCitizenOutcome | null> => {
  const linkedCitizenId = await FindCitizenIdByFederatedLinkAction(
    connectionSnapshot,
    providerIdentifier,
    verifiedProfile.providerSubjectIdentifier,
  );
  if (linkedCitizenId === null) {
    return null;
  }

  const existingRow = await FindCitizenIdentityByIdAction(connectionSnapshot, linkedCitizenId);
  if (existingRow === null) {
    return null;
  }

  const resolvedTrustScoreNumeric = Math.max(
    existingRow.trust_weight_score,
    verifiedProfile.trustWeightScoreNumeric,
  );
  if (resolvedTrustScoreNumeric > existingRow.trust_weight_score) {
    await UpgradeCitizenTrustScoreAction(
      connectionSnapshot,
      existingRow.citizen_id,
      resolvedTrustScoreNumeric,
      verifiedProfile.isIdentityLegallyVerifiedBoolean,
    );
  }

  return {
    citizenIdentifier: existingRow.citizen_id,
    assignedAuthorityRoleLiteral: existingRow.assigned_authority_role,
    trustWeightScoreNumeric: resolvedTrustScoreNumeric,
    fullLegalNameLiteral:
      existingRow.full_legal_name_literal ?? verifiedProfile.fullLegalNameLiteral,
  };
};

const resolveExistingEmailMatchedCitizenAction = async (
  connectionSnapshot: IFederatedConnectionSnapshot,
  providerIdentifier: TOAuthFederatedProviderIdentifier,
  verifiedProfile: IVerifiedOAuthUserProfile,
): Promise<IResolvedFederatedCitizenOutcome | null> => {
  if (verifiedProfile.providerEmailLiteral === null) {
    return null;
  }

  const emailMatchedRow = await FindCitizenIdentityByEmailAction(
    connectionSnapshot,
    verifiedProfile.providerEmailLiteral,
  );
  if (emailMatchedRow === null) {
    return null;
  }

  await InsertFederatedIdentityLinkAction(connectionSnapshot, {
    citizen_id: emailMatchedRow.citizen_id,
    provider_identifier: providerIdentifier,
    provider_subject_identifier: verifiedProfile.providerSubjectIdentifier,
    provider_email_literal: verifiedProfile.providerEmailLiteral,
  });

  const resolvedTrustScoreNumeric = Math.max(
    emailMatchedRow.trust_weight_score,
    verifiedProfile.trustWeightScoreNumeric,
  );
  if (resolvedTrustScoreNumeric > emailMatchedRow.trust_weight_score) {
    await UpgradeCitizenTrustScoreAction(
      connectionSnapshot,
      emailMatchedRow.citizen_id,
      resolvedTrustScoreNumeric,
      verifiedProfile.isIdentityLegallyVerifiedBoolean,
    );
  }

  return {
    citizenIdentifier: emailMatchedRow.citizen_id,
    assignedAuthorityRoleLiteral: emailMatchedRow.assigned_authority_role,
    trustWeightScoreNumeric: resolvedTrustScoreNumeric,
    fullLegalNameLiteral:
      emailMatchedRow.full_legal_name_literal ?? verifiedProfile.fullLegalNameLiteral,
  };
};

/**
 * Resuelve una identidad ciudadana existente por vínculo o email, o provisiona una nueva.
 *
 * @param connectionSnapshot - Parámetros de conexión Supabase con credenciales de servicio.
 * @param providerIdentifier - Identificador oficial del proveedor federado.
 * @param verifiedProfile - Perfil obtenido tras el intercambio de token.
 * @returns {Promise<IResolvedFederatedCitizenOutcome>} Identidad ciudadana consolidada.
 */
export const ResolveOrProvisionFederatedCitizenAction = async (
  connectionSnapshot: IFederatedConnectionSnapshot,
  providerIdentifier: TOAuthFederatedProviderIdentifier,
  verifiedProfile: IVerifiedOAuthUserProfile,
): Promise<IResolvedFederatedCitizenOutcome> => {
  const linkedCitizen = await resolveExistingLinkedCitizenAction(
    connectionSnapshot,
    providerIdentifier,
    verifiedProfile,
  );
  if (linkedCitizen !== null) {
    return linkedCitizen;
  }

  const emailMatchedCitizen = await resolveExistingEmailMatchedCitizenAction(
    connectionSnapshot,
    providerIdentifier,
    verifiedProfile,
  );
  if (emailMatchedCitizen !== null) {
    return emailMatchedCitizen;
  }

  const newCitizenId = globalThis.crypto.randomUUID();
  const fallbackSyntheticEmailLiteral =
    verifiedProfile.providerEmailLiteral ??
    `${providerIdentifier.toLowerCase()}+${newCitizenId}@federated.floripa-dignidade.local`;

  await InsertCitizenIdentityLedgerAction(connectionSnapshot, {
    citizen_id: newCitizenId,
    sync_correlation_id: connectionSnapshot.correlationIdentifier,
    trust_weight_score: verifiedProfile.trustWeightScoreNumeric,
    is_verified_human: verifiedProfile.isIdentityLegallyVerifiedBoolean,
    assigned_authority_role: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
    full_legal_name_literal: verifiedProfile.fullLegalNameLiteral,
    email_address_literal: fallbackSyntheticEmailLiteral,
  });

  await InsertFederatedIdentityLinkAction(connectionSnapshot, {
    citizen_id: newCitizenId,
    provider_identifier: providerIdentifier,
    provider_subject_identifier: verifiedProfile.providerSubjectIdentifier,
    provider_email_literal: verifiedProfile.providerEmailLiteral,
  });

  return {
    citizenIdentifier: newCitizenId,
    assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
    trustWeightScoreNumeric: verifiedProfile.trustWeightScoreNumeric,
    fullLegalNameLiteral: verifiedProfile.fullLegalNameLiteral,
  };
};
