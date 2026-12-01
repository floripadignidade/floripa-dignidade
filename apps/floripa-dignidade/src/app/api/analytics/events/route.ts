/**
 * @file apps/floripa-dignidade/src/app/api/analytics/events/route.ts
 * @section API Route Handler - Client Analytics Beacon Ingest Gateway
 * @description Orquestador Edge para la recepción segura de eventos de comportamiento y
 * Core Web Vitals emitidos por `TransmitAnalyticsBeacon` (`@floripa-dignidade/analytics`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import {
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../_shared/EdgeIngestSecurityGuard';
import { ExtractAnalyticsEventPayload } from './logic/ExtractAnalyticsEventPayload';
import { HandleAnalyticsIngestError } from './logic/HandleAnalyticsIngestError';
import { PersistAnalyticsEvent } from './logic/PersistAnalyticsEvent';

/** Ejecución Stateless en Vercel Edge Runtime para latencia mínima en beacons de cliente. */
export const runtime = 'edge';

const CORRELATION_HEADER_NAME_LITERAL = 'x-floripa-correlation-id';

const GATEWAY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'API_ANALYTICS_EVENTS_GATEWAY',
);

const GATEWAY_ORCHESTRATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_CLIENT_ANALYTICS_INGEST',
);

/**
 * Manejador POST: Protege origen/cuota IP, valida el evento, anonimiza bajo LGPD y persiste.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST entrante desde el navegador.
 * @returns {Promise<NextResponse>} Confirmación `202` o rechazo normalizado con correlación.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const headerCorrelationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get(CORRELATION_HEADER_NAME_LITERAL),
  );
  let activeCorrelationIdentifier = headerCorrelationIdentifier;

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'analytics',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier: headerCorrelationIdentifier,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    GATEWAY_ORCHESTRATION_OPERATION_CODE,
    headerCorrelationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const { validatedEventSnapshot, resolvedCorrelationIdentifier } =
          await ExtractAnalyticsEventPayload(incomingRequestSnapshot, headerCorrelationIdentifier);
        activeCorrelationIdentifier = resolvedCorrelationIdentifier;

        await PersistAnalyticsEvent(validatedEventSnapshot, resolvedCorrelationIdentifier);

        return NextResponse.json(
          {
            isOperationSuccessfulBoolean: true,
            acceptedEventNameLiteral: validatedEventSnapshot.eventName,
            trackingIdentifier: resolvedCorrelationIdentifier,
            occurrenceTimestampISO: new Date().toISOString(),
          },
          {
            status: 202,
            headers: {
              'Cache-Control': 'no-store',
              'X-Floripa-Correlation-ID': resolvedCorrelationIdentifier,
            },
          },
        );
      } catch (caughtExecutionError: unknown) {
        return HandleAnalyticsIngestError({
          caughtExecutionError,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier: activeCorrelationIdentifier,
        });
      }
    },
  );
};
