/**
 * @file apps/floripa-dignidade/src/app/api/auth/session/route.ts
 * @section API Route Handler - Portal Session Inspection & Issuance Gateway
 * @description Orquestador Edge para lectura (`GET`) con renovación deslizante automática
 * de cookies persistentes y emisión (`POST`) de `__Host-fd_portal_session` /
 * `fd_portal_session`, protegido por `ValidateEdgeIngestSecurityGuard` y `ReadBoundedJsonBody`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import { SignPortalSessionToken, VerifyPortalSessionToken } from '@floripa-dignidade/identity';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../_shared/EdgeIngestSecurityGuard';
import { ReadBoundedJsonBody } from '../../_shared/ReadBoundedJsonBody';
import { ExecutePortalSessionIssue } from './logic/ExecutePortalSessionIssue';
import {
  ApplyPortalSessionCookieAction,
  ClearPortalSessionCookiesAction,
  ReadPortalSessionTokenFromRequest,
  ResolveIsSecureHttpsProtocolBoolean,
  ShouldRenewSlidingSessionBoolean,
} from './logic/PortalSessionCookieHelpers';
import {
  BuildAuthenticatedSessionResponseSnapshot,
  BuildUnauthenticatedSessionResponseSnapshot,
  HandlePortalSessionGatewayError,
} from './logic/PortalSessionResponseHelpers';
import {
  MAXIMUM_PORTAL_SESSION_BODY_BYTES_QUANTITY,
  PortalSessionIssueRequestSchema,
} from './schemas/PortalSessionGateway.schema';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'API_PORTAL_SESSION_GATEWAY',
);
const GET_SESSION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INSPECT_PORTAL_SESSION_GATEWAY',
);
const POST_SESSION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ISSUE_PORTAL_SESSION_GATEWAY',
);
const REJECTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PORTAL_SESSION_REQUEST_REJECTED',
);
const SESSION_RENEWED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_SESSION_SLIDING_RENEWED');
const SESSION_VERIFIED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_SESSION_VERIFIED');
const ANONYMOUS_INSPECTED_OPERATION_CODE = OperationCodeSchema.parse(
  'PORTAL_SESSION_ANONYMOUS_INSPECTED',
);
const INVALID_COOKIE_CLEARED_OPERATION_CODE = OperationCodeSchema.parse(
  'PORTAL_SESSION_INVALID_CLEARED',
);

const buildNoStoreJsonResponseAction = (
  payloadSnapshot: unknown,
  statusNumeric: number,
  correlationIdentifier: CorrelationIdentifier,
): NextResponse =>
  NextResponse.json(payloadSnapshot, {
    status: statusNumeric,
    headers: {
      'Cache-Control': 'no-store',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
  });

const emitInspectionSignalAction = (
  severityLevelLiteral: 'INFO' | 'WARNING',
  operationCodeLiteral: OperationCode,
  correlationIdentifier: CorrelationIdentifier,
  messageContentLiteral: string,
  semanticIntentTag: string,
  metadataSnapshot: Readonly<Record<string, unknown>> = {},
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral,
    moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
    operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral,
    semanticIntentTag,
    contextMetadataSnapshot: Object.freeze(metadataSnapshot),
  });
};

const inspectActiveSessionAction = async (
  incomingRequestSnapshot: NextRequest,
  correlationIdentifier: CorrelationIdentifier,
): Promise<NextResponse> => {
  const rawTokenLiteral = ReadPortalSessionTokenFromRequest(incomingRequestSnapshot);
  const isSecureHttpsProtocolBoolean = ResolveIsSecureHttpsProtocolBoolean(incomingRequestSnapshot);

  if (!rawTokenLiteral) {
    emitInspectionSignalAction(
      'INFO',
      ANONYMOUS_INSPECTED_OPERATION_CODE,
      correlationIdentifier,
      'Consulta de estado de sesión sin cookie activa.',
      'USER_SESSION_STATE_CHECKED',
      { isAuthenticatedBoolean: false },
    );

    return buildNoStoreJsonResponseAction(
      BuildUnauthenticatedSessionResponseSnapshot(correlationIdentifier),
      200,
      correlationIdentifier,
    );
  }

  const verifiedSnapshot = await VerifyPortalSessionToken(rawTokenLiteral, {
    correlationIdentifier,
  });

  if (verifiedSnapshot === null) {
    emitInspectionSignalAction(
      'WARNING',
      INVALID_COOKIE_CLEARED_OPERATION_CODE,
      correlationIdentifier,
      'Cookie de sesión inválida o expirada depurada en lectura.',
      'USER_SESSION_INVALID_CLEARED',
    );

    const clearedResponse = buildNoStoreJsonResponseAction(
      BuildUnauthenticatedSessionResponseSnapshot(correlationIdentifier),
      200,
      correlationIdentifier,
    );
    ClearPortalSessionCookiesAction(clearedResponse, isSecureHttpsProtocolBoolean);
    return clearedResponse;
  }

  if (ShouldRenewSlidingSessionBoolean(verifiedSnapshot)) {
    const renewedResult = await SignPortalSessionToken({
      identityIdentifier: verifiedSnapshot.identityIdentifier ?? globalThis.crypto.randomUUID(),
      assignedAuthorityRoleLiteral: verifiedSnapshot.assignedAuthorityRoleLiteral,
      anonymizedPublicNameLiteral: verifiedSnapshot.anonymizedPublicNameLiteral ?? 'CIDADÃO',
      trustWeightScoreNumeric: verifiedSnapshot.trustWeightScoreNumeric,
      isSecureHttpsProtocolBoolean,
      correlationIdentifier,
    });

    emitInspectionSignalAction(
      'INFO',
      SESSION_RENEWED_OPERATION_CODE,
      correlationIdentifier,
      'Cookie persistente de sesión renovada por ventana deslizante.',
      'USER_SESSION_SLIDING_RENEWAL',
      {
        assignedAuthorityRoleLiteral: renewedResult.sessionSnapshot.assignedAuthorityRoleLiteral,
        cookieMaxAgeInSecondsQuantity: renewedResult.cookieMaxAgeInSecondsQuantity,
      },
    );

    const renewedResponse = buildNoStoreJsonResponseAction(
      BuildAuthenticatedSessionResponseSnapshot(
        renewedResult.sessionSnapshot,
        correlationIdentifier,
      ),
      200,
      correlationIdentifier,
    );
    ApplyPortalSessionCookieAction(renewedResponse, renewedResult);
    return renewedResponse;
  }

  emitInspectionSignalAction(
    'INFO',
    SESSION_VERIFIED_OPERATION_CODE,
    correlationIdentifier,
    'Sesión ciudadana verificada nominalmente en servidor.',
    'USER_SESSION_STATE_VERIFIED',
    {
      assignedAuthorityRoleLiteral: verifiedSnapshot.assignedAuthorityRoleLiteral,
      sessionMaxAgeInSecondsQuantity: verifiedSnapshot.sessionMaxAgeInSecondsQuantity,
    },
  );

  return buildNoStoreJsonResponseAction(
    BuildAuthenticatedSessionResponseSnapshot(verifiedSnapshot, correlationIdentifier),
    200,
    correlationIdentifier,
  );
};

/**
 * Manejador GET: Verifica cookie en servidor, aplica renovación deslizante y retorna claims sin PII.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP GET entrante.
 * @returns {Promise<NextResponse>} Snapshot de sesión vigente o estado no autenticado.
 */
export const GET = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-session-read',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: false,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    GET_SESSION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        return await inspectActiveSessionAction(incomingRequestSnapshot, correlationIdentifier);
      } catch (caughtExecutionError: unknown) {
        return HandlePortalSessionGatewayError({
          caughtExecutionError,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier,
        });
      }
    },
  );
};

/**
 * Manejador POST: Protege origen/cuota IP, verifica credenciales y emite cookie `HttpOnly`.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST entrante.
 * @returns {Promise<NextResponse>} Confirmación `201` con cookie firmada y claims sin PII.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-session-issue',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: true,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    POST_SESSION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const parsedBodyPayload = await ReadBoundedJsonBody({
          incomingRequest: incomingRequestSnapshot,
          maximumRawBodyBytesQuantity: MAXIMUM_PORTAL_SESSION_BODY_BYTES_QUANTITY,
          errorCodePrefixLiteral: 'PORTAL_SESSION',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          rejectionOperationCode: REJECTION_OPERATION_CODE,
          semanticIntentTag: 'PORTAL_SESSION_PAYLOAD_WARNING',
          correlationIdentifier,
        });

        const validationResult = PortalSessionIssueRequestSchema.safeParse(parsedBodyPayload);
        if (!validationResult.success) {
          const validationError = MapHttpErrorToException(
            400,
            'PORTAL_SESSION_CONTRACT_VIOLATION',
            {
              validationIssuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            },
          );
          ReportForensicException(validationError, correlationIdentifier);
          throw validationError;
        }

        const validatedRequest = validationResult.data;
        const activeCorrelationIdentifier = ResolveCorrelationIdentifier(
          validatedRequest.correlationIdentifier ?? correlationIdentifier,
        );
        const isSecureHttpsProtocolBoolean =
          ResolveIsSecureHttpsProtocolBoolean(incomingRequestSnapshot);

        const signedSessionResult = await ExecutePortalSessionIssue({
          requestSnapshot: validatedRequest,
          isSecureHttpsProtocolBoolean,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier: activeCorrelationIdentifier,
        });

        const createdResponse = buildNoStoreJsonResponseAction(
          BuildAuthenticatedSessionResponseSnapshot(
            signedSessionResult.sessionSnapshot,
            activeCorrelationIdentifier,
          ),
          201,
          activeCorrelationIdentifier,
        );
        ApplyPortalSessionCookieAction(createdResponse, signedSessionResult);
        return createdResponse;
      } catch (caughtExecutionError: unknown) {
        return HandlePortalSessionGatewayError({
          caughtExecutionError,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier,
        });
      }
    },
  );
};
