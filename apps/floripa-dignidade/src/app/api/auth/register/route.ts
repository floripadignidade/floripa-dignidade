/**
 * @file apps/floripa-dignidade/src/app/api/auth/register/route.ts
 * @section API Route Handler - Citizen Registration Gateway
 * @description Orquestador Edge `POST /api/auth/register` protegido contra abuso de origen,
 * tasa por IP y payloads desbordados (`4 KiB`). Crea identidad ciudadana local PBKDF2 y
 * emite cookie `HttpOnly` persistente (`1 año`) libre de PII.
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
import { ExecuteCitizenRegistration } from './logic/ExecuteCitizenRegistration';
import { CitizenRegisterRequestSchema } from './schemas/CitizenRegisterGateway.schema';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('API_CITIZEN_REGISTER_GATEWAY');
const REGISTER_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_CITIZEN_REGISTRATION_GATEWAY');
const REJECTION_OPERATION_CODE = OperationCodeSchema.parse('CITIZEN_REGISTRATION_REJECTED');

/**
 * Manejador POST: Registra nueva cuenta ciudadana local y emite sesión `HttpOnly`.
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
    bucketNamespaceLiteral: 'portal-auth-register',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: true,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    REGISTER_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const parsedBodyPayload = await ReadBoundedJsonBody({
          incomingRequest: incomingRequestSnapshot,
          maximumRawBodyBytesQuantity: MAXIMUM_PORTAL_SESSION_BODY_BYTES_QUANTITY,
          errorCodePrefixLiteral: 'CITIZEN_REGISTER',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          rejectionOperationCode: REJECTION_OPERATION_CODE,
          semanticIntentTag: 'CITIZEN_REGISTER_PAYLOAD_WARNING',
          correlationIdentifier,
        });

        const validationResult = CitizenRegisterRequestSchema.safeParse(parsedBodyPayload);
        if (!validationResult.success) {
          const validationError = MapHttpErrorToException(
            400,
            'CITIZEN_REGISTER_CONTRACT_VIOLATION',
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

        const signedSessionResult = await ExecuteCitizenRegistration({
          requestSnapshot: validatedRequest,
          isSecureHttpsProtocolBoolean,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier: activeCorrelationIdentifier,
        });

        const createdResponse = NextResponse.json(
          BuildAuthenticatedSessionResponseSnapshot(
            signedSessionResult.sessionSnapshot,
            activeCorrelationIdentifier,
          ),
          {
            status: 201,
            headers: {
              'Cache-Control': 'no-store',
              'X-Floripa-Correlation-ID': activeCorrelationIdentifier,
            },
          },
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
