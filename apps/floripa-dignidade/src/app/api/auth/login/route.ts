/**
 * @file apps/floripa-dignidade/src/app/api/auth/login/route.ts
 * @section API Route Handler - Citizen Login Gateway
 * @description Orquestador Edge `POST /api/auth/login` protegido contra abuso de origen,
 * cuota IP y payloads desbordados (`4 KiB`). Verifica credenciales PBKDF2-SHA256,
 * gestiona bloqueos tras 5 intentos fallidos y emite cookie `HttpOnly` renovable.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../_shared/EdgeIngestSecurityGuard';
import { ReadBoundedJsonBody } from '../../_shared/ReadBoundedJsonBody';
import {
  ApplyPortalSessionCookieAction,
  ResolveIsSecureHttpsProtocolBoolean,
} from '../session/logic/PortalSessionCookieHelpers';
import {
  BuildAuthenticatedSessionResponseSnapshot,
  HandlePortalSessionGatewayError,
} from '../session/logic/PortalSessionResponseHelpers';
import { MAXIMUM_PORTAL_SESSION_BODY_BYTES_QUANTITY } from '../session/schemas/PortalSessionGateway.schema';
import { ExecuteCitizenLogin } from './logic/ExecuteCitizenLogin';
import { CitizenLoginRequestSchema } from './schemas/CitizenLoginGateway.schema';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('API_CITIZEN_LOGIN_GATEWAY');
const LOGIN_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_CITIZEN_LOGIN_GATEWAY');
const REJECTION_OPERATION_CODE = OperationCodeSchema.parse('CITIZEN_LOGIN_REJECTED');

/**
 * Manejador POST: Autentica credenciales locales y emite cookie de sesión persistente.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST entrante.
 * @returns {Promise<NextResponse>} Confirmación `200` con cookie firmada y claims sin PII.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-auth-login',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: true,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    LOGIN_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const parsedBodyPayload = await ReadBoundedJsonBody({
          incomingRequest: incomingRequestSnapshot,
          maximumRawBodyBytesQuantity: MAXIMUM_PORTAL_SESSION_BODY_BYTES_QUANTITY,
          errorCodePrefixLiteral: 'CITIZEN_LOGIN',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          rejectionOperationCode: REJECTION_OPERATION_CODE,
          semanticIntentTag: 'CITIZEN_LOGIN_PAYLOAD_WARNING',
          correlationIdentifier,
        });

        const validationResult = CitizenLoginRequestSchema.safeParse(parsedBodyPayload);
        if (!validationResult.success) {
          const validationError = MapHttpErrorToException(400, 'CITIZEN_LOGIN_CONTRACT_VIOLATION', {
            validationIssuesCollection: validationResult.error.flatten(),
            correlationIdentifier,
          });
          ReportForensicException(validationError, correlationIdentifier);
          throw validationError;
        }

        const validatedRequest = validationResult.data;
        const activeCorrelationIdentifier = ResolveCorrelationIdentifier(
          validatedRequest.correlationIdentifier ?? correlationIdentifier,
        );
        const isSecureHttpsProtocolBoolean =
          ResolveIsSecureHttpsProtocolBoolean(incomingRequestSnapshot);

        const signedSessionResult = await ExecuteCitizenLogin({
          requestSnapshot: validatedRequest,
          isSecureHttpsProtocolBoolean,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier: activeCorrelationIdentifier,
        });

        const authenticatedResponse = NextResponse.json(
          BuildAuthenticatedSessionResponseSnapshot(
            signedSessionResult.sessionSnapshot,
            activeCorrelationIdentifier,
          ),
          {
            status: 200,
            headers: {
              'Cache-Control': 'no-store',
              'X-Floripa-Correlation-ID': activeCorrelationIdentifier,
            },
          },
        );
        ApplyPortalSessionCookieAction(authenticatedResponse, signedSessionResult);
        return authenticatedResponse;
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
