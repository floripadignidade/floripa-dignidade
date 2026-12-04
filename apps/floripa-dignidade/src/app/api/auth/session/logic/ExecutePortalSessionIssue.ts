/**
 * @file apps/floripa-dignidade/src/app/api/auth/session/logic/ExecutePortalSessionIssue.ts
 * @section API Auth Gateway - Server-Verified Portal Session Issuer (Atom)
 * @description Ejecuta la emisión autorizada de tokens `fd1.*` del portal ciudadano.
 * Impide la auto-asignación de roles desde el cliente: únicamente emite sesiones anónimas
 * o sesiones administrativas previamente verificadas en tiempo constante contra
 * `EMERGENCY_SECURITY_TOKEN` mediante `ValidateInfrastructureAdministrativeAuthority`.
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
import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type ISignedPortalSessionResult,
  SignPortalSessionToken,
  ValidateInfrastructureAdministrativeAuthority,
} from '@floripa-dignidade/identity';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import type { TPortalSessionIssueRequest } from '../schemas/PortalSessionGateway.schema';

export interface IExecutePortalSessionIssueParameters {
  readonly requestSnapshot: TPortalSessionIssueRequest;
  readonly isSecureHttpsProtocolBoolean: boolean;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

interface IVerifiedActorDescriptor {
  readonly assignedAuthorityRoleLiteral: TIdentityAccessRole;
  readonly anonymizedPublicNameLiteral: string;
  readonly trustWeightScoreNumeric: number;
}

const SESSION_CREATED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_SESSION_CREATED');

const resolveVerifiedActorDescriptorAction = async (
  requestSnapshot: TPortalSessionIssueRequest,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IVerifiedActorDescriptor> => {
  if (requestSnapshot.sessionModeLiteral === 'ANONYMOUS_CITIZEN') {
    return Object.freeze({
      assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
      anonymizedPublicNameLiteral: 'CIDADÃO ANÔNIMO',
      trustWeightScoreNumeric: 0.1,
    });
  }

  const isChallengeAuthorizedBoolean = await ValidateInfrastructureAdministrativeAuthority(
    {
      administrativeSecurityTokenLiteral: requestSnapshot.administrativeSecurityTokenLiteral,
    },
    correlationIdentifier,
  );

  if (!isChallengeAuthorizedBoolean) {
    const unauthorizedException = MapHttpErrorToException(
      401,
      'ADMINISTRATIVE_CHALLENGE_REJECTED',
      { correlationIdentifier },
    );
    ReportForensicException(unauthorizedException, correlationIdentifier);
    throw unauthorizedException;
  }

  return Object.freeze({
    assignedAuthorityRoleLiteral:
      IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
    anonymizedPublicNameLiteral: 'AUDITOR INSTITUCIONAL',
    trustWeightScoreNumeric: 1.0,
  });
};

/**
 * Verifica credenciales permitidas en servidor y emite la sesión firmada `fd1.*`.
 *
 * @param parametersSnapshot - Solicitud validada, flag HTTPS y contexto de telemetría.
 * @returns {Promise<ISignedPortalSessionResult>} Token firmado, atributos de cookie y snapshot.
 */
export const ExecutePortalSessionIssue = async (
  parametersSnapshot: IExecutePortalSessionIssueParameters,
): Promise<ISignedPortalSessionResult> => {
  const {
    requestSnapshot,
    isSecureHttpsProtocolBoolean,
    gatewayModuleIdentifier,
    correlationIdentifier,
  } = parametersSnapshot;

  const actorDescriptor = await resolveVerifiedActorDescriptorAction(
    requestSnapshot,
    correlationIdentifier,
  );

  const signedSessionResult = await SignPortalSessionToken({
    identityIdentifier: globalThis.crypto.randomUUID(),
    assignedAuthorityRoleLiteral: actorDescriptor.assignedAuthorityRoleLiteral,
    anonymizedPublicNameLiteral: actorDescriptor.anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: actorDescriptor.trustWeightScoreNumeric,
    isSecureHttpsProtocolBoolean,
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: gatewayModuleIdentifier,
    operationCodeLiteral: SESSION_CREATED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Sesión de portal emitida bajo modo [${requestSnapshot.sessionModeLiteral}].`,
    semanticIntentTag: 'USER_SESSION_CREATED',
    contextMetadataSnapshot: Object.freeze({
      sessionModeLiteral: requestSnapshot.sessionModeLiteral,
      assignedAuthorityRoleLiteral: actorDescriptor.assignedAuthorityRoleLiteral,
      cookieMaxAgeInSecondsQuantity: signedSessionResult.cookieMaxAgeInSecondsQuantity,
      isSecureHttpsProtocolBoolean,
    }),
  });

  return signedSessionResult;
};
