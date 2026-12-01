/**
 * @file apps/floripa-dignidade/src/app/api/telemetry/ingest/route.ts
 * @section API Route Handler - Client Telemetry Ingest Gateway
 * @description Orquestador Edge para la recepción perimetral segura de lotes telemétricos
 * emitidos desde el navegador hacia `public.system_telemetry_logs`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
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
import { ExtractTelemetryIngestBatch } from './logic/ExtractTelemetryIngestBatch';
import { HandleTelemetryIngestError } from './logic/HandleTelemetryIngestError';
import { PersistClientTelemetryBatch } from './logic/PersistClientTelemetryBatch';

/** Ejecución Stateless en Edge Runtime de Vercel para latencia mínima en beacons de cliente. */
export const runtime = 'edge';

const CORRELATION_HEADER_NAME_LITERAL = 'x-floripa-correlation-id';

const GATEWAY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'API_TELEMETRY_INGEST_GATEWAY',
);

const GATEWAY_ORCHESTRATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_CLIENT_TELEMETRY_INGEST',
);

/**
 * Manejador POST: Protege origen/cuota IP, valida el lote telemétrico y persiste en Supabase.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST entrante desde `fetch` o `sendBeacon`.
 * @returns {Promise<NextResponse>} Confirmación `202` o error normalizado con correlación.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get(CORRELATION_HEADER_NAME_LITERAL),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'telemetry',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    GATEWAY_ORCHESTRATION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const validatedBatchSnapshot = await ExtractTelemetryIngestBatch(
          incomingRequestSnapshot,
          correlationIdentifier,
        );

        const { persistedSignalsQuantity } = await PersistClientTelemetryBatch(
          validatedBatchSnapshot,
          correlationIdentifier,
        );

        return NextResponse.json(
          {
            isOperationSuccessfulBoolean: true,
            acceptedSignalsQuantity: persistedSignalsQuantity,
            trackingIdentifier: correlationIdentifier,
            occurrenceTimestampISO: new Date().toISOString(),
          },
          {
            status: 202,
            headers: {
              'Cache-Control': 'no-store',
              'X-Floripa-Correlation-ID': correlationIdentifier,
            },
          },
        );
      } catch (caughtExecutionError: unknown) {
        return HandleTelemetryIngestError({
          caughtExecutionError,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier,
        });
      }
    },
  );
};
