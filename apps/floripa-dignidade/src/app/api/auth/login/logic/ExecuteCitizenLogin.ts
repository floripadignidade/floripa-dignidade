/**
 * @file apps/floripa-dignidade/src/app/api/auth/login/logic/ExecuteCitizenLogin.ts
 * @section API Auth Gateway - Citizen Login Orchestrator (Atom)
 * @description Orquesta la autenticación ciudadana por credenciales: verifica bloqueo
 * temporal vigente (`EvaluateCitizenAccountLockStatus`), compara hash PBKDF2-SHA256
 * en tiempo constante (`VerifyCitizenPassword`), actualiza contador o reinicio tras
 * fallo/éxito (`RecordCitizenLoginAttemptOutcome`) y emite cookie `HttpOnly` con
 * renovación deslizante habilitada.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  AnonymizeIdentityName,
  EvaluateCitizenAccountLockStatus,
  type ISignedPortalSessionResult,
  RecordCitizenLoginAttemptOutcome,
  SignPortalSessionToken,
  VerifyCitizenPassword,
} from '@floripa-dignidade/identity';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import {
  FindCitizenCredentialByIdAction,
  FindCitizenIdentityByEmailAction,
} from '../../_shared/CitizenIdentityDatabaseClient';
import type { ICitizenLoginRequest } from '../schemas/CitizenLoginGateway.schema';

export interface IExecuteCitizenLoginParameters {
  readonly requestSnapshot: ICitizenLoginRequest;
  readonly isSecureHttpsProtocolBoolean: boolean;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const DEFAULT_REGISTERED_PUBLIC_NAME_LITERAL = 'CIDADÃO REGISTRADO';
const LOGIN_COMPLETED_OPERATION_CODE = OperationCodeSchema.parse('CITIZEN_LOGIN_COMPLETED');

const throwInvalidCredentialsAction = (correlationIdentifier: CorrelationIdentifier): never => {
  const unauthorizedException = MapHttpErrorToException(401, 'INVALID_CITIZEN_CREDENTIALS', {
    correlationIdentifier,
  });
  ReportForensicException(unauthorizedException, correlationIdentifier);
  throw unauthorizedException;
};

const throwAccountLockedAction = (
  remainingLockDurationInSecondsQuantity: number,
  correlationIdentifier: CorrelationIdentifier,
): never => {
  const lockedException = MapHttpErrorToException(429, 'CITIZEN_ACCOUNT_TEMPORARILY_LOCKED', {
    remainingLockDurationInSecondsQuantity,
    correlationIdentifier,
  });
  ReportForensicException(lockedException, correlationIdentifier);
  throw lockedException;
};

/**
 * Autentica credenciales locales verificando bloqueo y hash PBKDF2 en tiempo constante.
 *
 * @param parametersSnapshot - Correo, contraseña, flag HTTPS y correlación SRE.
 * @returns {Promise<ISignedPortalSessionResult>} Sesión firmada `fd1.*` lista para cookie.
 */
export const ExecuteCitizenLogin = async (
  parametersSnapshot: IExecuteCitizenLoginParameters,
): Promise<ISignedPortalSessionResult> => {
  const {
    requestSnapshot,
    isSecureHttpsProtocolBoolean,
    gatewayModuleIdentifier,
    correlationIdentifier,
  } = parametersSnapshot;

  const environmentVariables = await ValidateEnvironmentContract(correlationIdentifier);
  const connectionSnapshot = {
    supabaseUrlLiteral: environmentVariables.SUPABASE_URL,
    serviceRoleKeySecret: environmentVariables.SUPABASE_SERVICE_ROLE_KEY,
    correlationIdentifier,
  };

  const identityRow = await FindCitizenIdentityByEmailAction(
    connectionSnapshot,
    requestSnapshot.emailAddressLiteral,
  );
  if (identityRow === null) {
    return throwInvalidCredentialsAction(correlationIdentifier);
  }

  const credentialRow = await FindCitizenCredentialByIdAction(
    connectionSnapshot,
    identityRow.citizen_id,
  );
  if (credentialRow === null) {
    return throwInvalidCredentialsAction(correlationIdentifier);
  }

  const currentLockStatus = EvaluateCitizenAccountLockStatus(
    credentialRow.locked_until_timestamp_iso,
  );
  if (currentLockStatus.isAccountLockedBoolean) {
    return throwAccountLockedAction(
      currentLockStatus.remainingLockDurationInSecondsQuantity,
      correlationIdentifier,
    );
  }

  const isPasswordValidBoolean = await VerifyCitizenPassword({
    candidatePasswordLiteral: requestSnapshot.passwordLiteral,
    storedPasswordHashLiteral: credentialRow.password_hash_literal,
    storedPasswordSaltLiteral: credentialRow.password_salt_literal,
    correlationIdentifier,
  });

  if (!isPasswordValidBoolean) {
    const updatedLockStatus = await RecordCitizenLoginAttemptOutcome({
      citizenIdentifier: identityRow.citizen_id,
      outcomeLiteral: 'FAILURE',
      currentFailedAttemptsCount: credentialRow.failed_login_attempts_count,
      previousLockedUntilTimestampISO: credentialRow.locked_until_timestamp_iso,
      correlationIdentifier,
    });

    if (updatedLockStatus.isAccountLockedBoolean) {
      return throwAccountLockedAction(
        updatedLockStatus.remainingLockDurationInSecondsQuantity,
        correlationIdentifier,
      );
    }

    return throwInvalidCredentialsAction(correlationIdentifier);
  }

  if (
    credentialRow.failed_login_attempts_count > 0 ||
    credentialRow.locked_until_timestamp_iso !== null
  ) {
    await RecordCitizenLoginAttemptOutcome({
      citizenIdentifier: identityRow.citizen_id,
      outcomeLiteral: 'SUCCESS',
      correlationIdentifier,
    });
  }

  const anonymizedPublicNameLiteral = identityRow.full_legal_name_literal
    ? await AnonymizeIdentityName(
        {
          fullLegalNameLiteral: identityRow.full_legal_name_literal,
          anonymousPlaceholderLiteral: DEFAULT_REGISTERED_PUBLIC_NAME_LITERAL,
        },
        correlationIdentifier,
      )
    : DEFAULT_REGISTERED_PUBLIC_NAME_LITERAL;

  const signedSessionResult = await SignPortalSessionToken({
    identityIdentifier: identityRow.citizen_id,
    assignedAuthorityRoleLiteral: identityRow.assigned_authority_role,
    anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: identityRow.trust_weight_score,
    isSecureHttpsProtocolBoolean,
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: gatewayModuleIdentifier,
    operationCodeLiteral: LOGIN_COMPLETED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Inicio de sesión ciudadano local completado con éxito.',
    semanticIntentTag: 'CITIZEN_LOGIN_SUCCEEDED',
    contextMetadataSnapshot: Object.freeze({
      assignedAuthorityRoleLiteral: identityRow.assigned_authority_role,
      isSecureHttpsProtocolBoolean,
    }),
  });

  return signedSessionResult;
};
