/**
 * @file apps/floripa-dignidade/src/app/api/auth/logout/route.ts
 * @section API Route Handler - Portal Session Termination Gateway
 * @description Orquestador Edge para cierre de sesión ciudadano con protección CSRF/cuota IP,
 * invalidación determinista de cookies `__Host-fd_portal_session` / `fd_portal_session`
 * (`Max-Age=0`) y trazabilidad SRE sin PII.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { IDENTITY_ACCESS_ROLES_COLLECTION } from '@floripa-dignidade/contracts';
import { VerifyPortalSessionToken } from '@floripa-dignidade/identity';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../_shared/EdgeIngestSecurityGuard';
import {
  ClearPortalSessionCookiesAction,
  ReadPortalSessionTokenFromRequest,
  ResolveIsSecureHttpsProtocolBoolean,
} from '../session/logic/PortalSessionCookieHelpers';
import { HandlePortalSessionGatewayError } from '../session/logic/PortalSessionResponseHelpers';
import { PortalLogoutGatewayResponseSchema } from '../session/schemas/PortalSessionGateway.schema';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'API_PORTAL_LOGOUT_GATEWAY',
);
const LOGOUT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_PORTAL_LOGOUT_GATEWAY',
);
const SESSION_TERMINATED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PORTAL_SESSION_TERMINATED',
);

/**
 * Manejador POST: Protege origen/cuota IP, invalida las cookies de sesión y registra cierre SRE.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST de cierre de sesión.
 * @returns {Promise<NextResponse>} Confirmación `200` con expiración inmediata `Max-Age=0`.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-session-logout',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: true,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    LOGOUT_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const existingTokenLiteral = ReadPortalSessionTokenFromRequest(incomingRequestSnapshot);
        const existingSessionSnapshot = existingTokenLiteral
          ? await VerifyPortalSessionToken(existingTokenLiteral, { correlationIdentifier })
          : null;
        const isSecureHttpsProtocolBoolean =
          ResolveIsSecureHttpsProtocolBoolean(incomingRequestSnapshot);

        const logoutPayload = PortalLogoutGatewayResponseSchema.parse({
          isOperationSuccessfulBoolean: true,
          isSessionTerminatedBoolean: true,
          defaultFallbackRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
          trackingIdentifier: correlationIdentifier,
          occurrenceTimestampISO: new Date().toISOString(),
        });

        const logoutResponse = NextResponse.json(logoutPayload, {
          status: 200,
          headers: {
            'Cache-Control': 'no-store',
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
        });
        ClearPortalSessionCookiesAction(logoutResponse, isSecureHttpsProtocolBoolean);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          operationCodeLiteral: SESSION_TERMINATED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Sesión ciudadana invalidada deterministamente en servidor.',
          semanticIntentTag: 'USER_SESSION_LOGOUT_COMPLETED',
          contextMetadataSnapshot: Object.freeze({
            hasActiveSessionBoolean: existingSessionSnapshot !== null,
            previousRoleLiteral:
              existingSessionSnapshot?.assignedAuthorityRoleLiteral ??
              IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
            isSecureHttpsProtocolBoolean,
          }),
        });

        return logoutResponse;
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
