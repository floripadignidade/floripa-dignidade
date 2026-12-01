/**
 * @file apps/floripa-dignidade/src/app/api/presence/sync/route.ts
 * @section API Route Handler - Citizen Presence Synchronization Gateway
 * @description Orquestador Edge para recepción de pulsos de presencia desde hooks cliente
 * (`usePresenceTransmissionConnector`), aplicando validación de origen, cuota IP, verificación
 * opcional de cookie `__Host-fd_portal_session` y delegación servidor en `ExecutePresenceSyncTransaction`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import { ExecutePresenceSyncTransaction } from '@floripa-dignidade/messaging-engine';
import {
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
import {
  BuildPresenceSyncErrorResponseAction,
  VerifyOptionalPresenceSessionOwnershipAction,
} from './logic/HandlePresenceSyncHelpers';
import {
  MAXIMUM_PRESENCE_SYNC_BODY_BYTES_QUANTITY,
  PresenceSyncRequestSchema,
} from './schemas/PresenceSyncRequest.schema';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'API_PRESENCE_SYNC_GATEWAY',
);
const GATEWAY_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_PRESENCE_SYNC_GATEWAY',
);
const REJECTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PRESENCE_SYNC_REQUEST_REJECTED',
);

/**
 * Manejador POST: Valida, verifica posesión de sesión si aplica y sincroniza presencia en Supabase.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST emitida por el hook cliente de presencia.
 * @returns {Promise<NextResponse>} Confirmación `202` o error normalizado con correlación.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'presence',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    GATEWAY_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const parsedBodyPayload = await ReadBoundedJsonBody({
          incomingRequest: incomingRequestSnapshot,
          maximumRawBodyBytesQuantity: MAXIMUM_PRESENCE_SYNC_BODY_BYTES_QUANTITY,
          errorCodePrefixLiteral: 'PRESENCE_SYNC',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          rejectionOperationCode: REJECTION_OPERATION_CODE,
          semanticIntentTag: 'PRESENCE_SYNC_VALIDATION_WARNING',
          correlationIdentifier,
        });

        const validationResult = PresenceSyncRequestSchema.safeParse(parsedBodyPayload);
        if (!validationResult.success) {
          const validationError = MapHttpErrorToException(400, 'PRESENCE_SYNC_CONTRACT_VIOLATION', {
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

        await VerifyOptionalPresenceSessionOwnershipAction(
          incomingRequestSnapshot,
          validatedRequest.citizenIdentifier,
          activeCorrelationIdentifier,
        );

        await ExecutePresenceSyncTransaction({
          citizenIdentifier: validatedRequest.citizenIdentifier,
          currentAvailabilityStatus: validatedRequest.currentAvailabilityStatus,
          lastHeartbeatTimestampISO: validatedRequest.lastHeartbeatTimestampISO,
          correlationIdentifier: activeCorrelationIdentifier,
          ...(validatedRequest.customStatusMessageLiteral !== undefined && {
            customStatusMessageLiteral: validatedRequest.customStatusMessageLiteral,
          }),
          ...(validatedRequest.activePushTokenSecret !== undefined && {
            activePushTokenSecret: validatedRequest.activePushTokenSecret,
          }),
          ...(validatedRequest.lastActivePlatformLiteral !== undefined && {
            lastActivePlatformLiteral: validatedRequest.lastActivePlatformLiteral,
          }),
        });

        return NextResponse.json(
          {
            isOperationSuccessfulBoolean: true,
            trackingIdentifier: activeCorrelationIdentifier,
            occurrenceTimestampISO: new Date().toISOString(),
          },
          {
            status: 202,
            headers: {
              'Cache-Control': 'no-store',
              'X-Floripa-Correlation-ID': activeCorrelationIdentifier,
            },
          },
        );
      } catch (caughtExecutionError: unknown) {
        return BuildPresenceSyncErrorResponseAction(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
