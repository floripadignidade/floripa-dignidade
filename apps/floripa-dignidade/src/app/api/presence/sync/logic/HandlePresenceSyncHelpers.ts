/**
 * @file apps/floripa-dignidade/src/app/api/presence/sync/logic/HandlePresenceSyncHelpers.ts
 * @section Edge Gateways - Presence Synchronization Security & Error Helpers
 * @description Sub-átomos para verificación opcional de propiedad de sesión y construcción
 * segura de respuestas de error sin doble reporte forense en `/api/presence/sync`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { IDENTITY_ACCESS_ROLES_COLLECTION } from '@floripa-dignidade/contracts';
import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  VerifyPortalSessionToken,
} from '@floripa-dignidade/identity';
import { type CorrelationIdentifier, ReportForensicException } from '@floripa-dignidade/telemetry';

/**
 * Si existe cookie de sesión del portal, verifica firma HMAC y propiedad del `citizenIdentifier`.
 *
 * @param incomingRequest - Solicitud HTTP entrante.
 * @param targetCitizenIdentifier - Identificador UUID objetivo de la mutación.
 * @param correlationIdentifier - UUID v4 unificado de trazabilidad.
 */
export const VerifyOptionalPresenceSessionOwnershipAction = async (
  incomingRequest: NextRequest,
  targetCitizenIdentifier: string,
  correlationIdentifier: CorrelationIdentifier,
): Promise<void> => {
  const sessionTokenLiteral =
    incomingRequest.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value ??
    incomingRequest.cookies.get(PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL)?.value;

  if (!sessionTokenLiteral) {
    return;
  }

  const sessionSnapshot = await VerifyPortalSessionToken(sessionTokenLiteral, {
    correlationIdentifier,
  });

  if (sessionSnapshot === null) {
    throw MapHttpErrorToException(401, 'PRESENCE_SESSION_TOKEN_INVALID', {
      correlationIdentifier,
    });
  }

  const isGlobalAdministratorBoolean =
    sessionSnapshot.assignedAuthorityRoleLiteral ===
      IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR ||
    sessionSnapshot.assignedAuthorityRoleLiteral ===
      IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER;

  if (
    !isGlobalAdministratorBoolean &&
    sessionSnapshot.identityIdentifier !== targetCitizenIdentifier
  ) {
    throw MapHttpErrorToException(403, 'PRESENCE_OWNERSHIP_MISMATCH', {
      correlationIdentifier,
    });
  }
};

/**
 * Construye la respuesta HTTP segura preservando `GlobalBaseException` sin revelar detalles `5xx`.
 *
 * @param caughtExecutionError - Excepción capturada en el handler POST.
 * @param correlationIdentifier - UUID v4 de correlación distribuida.
 * @returns {NextResponse} Respuesta JSON con `Cache-Control: no-store`.
 */
export const BuildPresenceSyncErrorResponseAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): NextResponse => {
  const isAlreadyNormalizedBoolean = caughtExecutionError instanceof GlobalBaseException;
  const normalizedException = isAlreadyNormalizedBoolean
    ? caughtExecutionError
    : MapHttpErrorToException(500, 'UNEXPECTED_PRESENCE_SYNC_FAULT', {
        originalErrorLiteral:
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError),
        correlationIdentifier,
      });

  if (!isAlreadyNormalizedBoolean) {
    ReportForensicException(normalizedException, correlationIdentifier);
  }

  const isInternalErrorBoolean = normalizedException.httpStatusCodeNumeric >= 500;

  return NextResponse.json(
    {
      isOperationSuccessfulBoolean: false,
      errorIdentifierLiteral: normalizedException.operationalErrorCodeLiteral,
      trackingIdentifier: correlationIdentifier,
      ...(!isInternalErrorBoolean && {
        errorCodeLiteral: normalizedException.message,
      }),
    },
    {
      status: normalizedException.httpStatusCodeNumeric,
      headers: {
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    },
  );
};
