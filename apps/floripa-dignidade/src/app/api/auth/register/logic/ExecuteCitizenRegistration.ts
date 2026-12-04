/**
 * @file apps/floripa-dignidade/src/app/api/auth/register/logic/ExecuteCitizenRegistration.ts
 * @section API Auth Gateway - Citizen Registration Orchestrator (Atom)
 * @description Orquesta el registro ciudadano local: verifica fortaleza de clave
 * (`EvaluatePasswordStrength`), valida unicidad de correo en `citizen_identities_ledger`,
 * deriva hash PBKDF2-SHA256 (`HashCitizenPassword`), persiste en
 * `citizen_auth_credentials` con reversión compensatoria y emite cookie persistente de 1 año.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { IDENTITY_ACCESS_ROLES_COLLECTION } from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { MapHttpErrorToException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  AnonymizeIdentityName,
  EvaluatePasswordStrength,
  HashCitizenPassword,
  type ISignedPortalSessionResult,
  SignPortalSessionToken,
} from '@floripa-dignidade/identity';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import {
  FindCitizenIdentityByEmailAction,
  InsertCitizenAuthCredentialsAction,
  InsertCitizenIdentityLedgerAction,
  RollbackCitizenIdentityLedgerAction,
} from '../../_shared/CitizenIdentityDatabaseClient';
import type { ICitizenRegisterRequest } from '../schemas/CitizenRegisterGateway.schema';

export interface IExecuteCitizenRegistrationParameters {
  readonly requestSnapshot: ICitizenRegisterRequest;
  readonly isSecureHttpsProtocolBoolean: boolean;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const DEFAULT_REGISTERED_PUBLIC_NAME_LITERAL = 'CIDADÃO REGISTRADO';
const INITIAL_LOCAL_TRUST_SCORE_NUMERIC = 0.2;
const REGISTRATION_COMPLETED_OPERATION_CODE = OperationCodeSchema.parse(
  'CITIZEN_REGISTRATION_COMPLETED',
);

/**
 * Ejecuta el alta segura de un ciudadano local y firma su cookie `HttpOnly` de sesión.
 *
 * @param parametersSnapshot - Datos validados de registro, protocolo HTTPS y trazabilidad SRE.
 * @returns {Promise<ISignedPortalSessionResult>} Sesión firmada lista para cookie `HttpOnly`.
 */
export const ExecuteCitizenRegistration = async (
  parametersSnapshot: IExecuteCitizenRegistrationParameters,
): Promise<ISignedPortalSessionResult> => {
  const {
    requestSnapshot,
    isSecureHttpsProtocolBoolean,
    gatewayModuleIdentifier,
    correlationIdentifier,
  } = parametersSnapshot;

  const passwordEvaluation = EvaluatePasswordStrength(requestSnapshot.passwordLiteral);
  if (!passwordEvaluation.meetsSecurityStandardsBoolean) {
    const validationException = new ValidationException('PASSWORD_BELOW_SECURITY_STANDARDS', {
      hasMinimumLengthBoolean: passwordEvaluation.hasMinimumLengthBoolean,
      hasUppercaseLetterBoolean: passwordEvaluation.hasUppercaseLetterBoolean,
      hasLowercaseLetterBoolean: passwordEvaluation.hasLowercaseLetterBoolean,
      hasNumericDigitBoolean: passwordEvaluation.hasNumericDigitBoolean,
      hasSpecialSymbolBoolean: passwordEvaluation.hasSpecialSymbolBoolean,
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  const environmentVariables = await ValidateEnvironmentContract(correlationIdentifier);
  const connectionSnapshot = {
    supabaseUrlLiteral: environmentVariables.SUPABASE_URL,
    serviceRoleKeySecret: environmentVariables.SUPABASE_SERVICE_ROLE_KEY,
    correlationIdentifier,
  };

  const existingIdentityRow = await FindCitizenIdentityByEmailAction(
    connectionSnapshot,
    requestSnapshot.emailAddressLiteral,
  );
  if (existingIdentityRow !== null) {
    const conflictException = MapHttpErrorToException(409, 'CITIZEN_EMAIL_ALREADY_REGISTERED', {
      correlationIdentifier,
    });
    ReportForensicException(conflictException, correlationIdentifier);
    throw conflictException;
  }

  const citizenIdentifier = globalThis.crypto.randomUUID();
  const hashedPasswordResult = await HashCitizenPassword(
    requestSnapshot.passwordLiteral,
    correlationIdentifier,
  );

  await InsertCitizenIdentityLedgerAction(connectionSnapshot, {
    citizen_id: citizenIdentifier,
    sync_correlation_id: correlationIdentifier,
    trust_weight_score: INITIAL_LOCAL_TRUST_SCORE_NUMERIC,
    is_verified_human: false,
    assigned_authority_role: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
    full_legal_name_literal: requestSnapshot.fullLegalNameLiteral ?? null,
    email_address_literal: requestSnapshot.emailAddressLiteral,
  });

  try {
    await InsertCitizenAuthCredentialsAction(connectionSnapshot, {
      citizen_id: citizenIdentifier,
      password_hash_literal: hashedPasswordResult.passwordHashLiteral,
      password_salt_literal: hashedPasswordResult.passwordSaltLiteral,
      hash_algorithm_literal: hashedPasswordResult.hashAlgorithmLiteral,
      failed_login_attempts_count: 0,
      locked_until_timestamp_iso: null,
    });
  } catch (caughtError: unknown) {
    await RollbackCitizenIdentityLedgerAction(connectionSnapshot, citizenIdentifier);
    throw caughtError;
  }

  const anonymizedPublicNameLiteral = requestSnapshot.fullLegalNameLiteral
    ? await AnonymizeIdentityName(
        {
          fullLegalNameLiteral: requestSnapshot.fullLegalNameLiteral,
          anonymousPlaceholderLiteral: DEFAULT_REGISTERED_PUBLIC_NAME_LITERAL,
        },
        correlationIdentifier,
      )
    : DEFAULT_REGISTERED_PUBLIC_NAME_LITERAL;

  const signedSessionResult = await SignPortalSessionToken({
    identityIdentifier: citizenIdentifier,
    assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
    anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: INITIAL_LOCAL_TRUST_SCORE_NUMERIC,
    isSecureHttpsProtocolBoolean,
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: gatewayModuleIdentifier,
    operationCodeLiteral: REGISTRATION_COMPLETED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Cuenta ciudadana registrada exitosamente con credencial PBKDF2-SHA256.',
    semanticIntentTag: 'CITIZEN_ACCOUNT_REGISTERED',
    contextMetadataSnapshot: Object.freeze({
      assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
      isSecureHttpsProtocolBoolean,
    }),
  });

  return signedSessionResult;
};
