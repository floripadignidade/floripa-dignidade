/**
 * @file libs/core/routing/src/lib/logic/GlobalRequestOrchestrator.ts
 * @section Routing Logic - Global Request Perimeter Orchestrator
 * @description Orquestador perimetral de red encargado de coordinar la canalización de
 * sensores de frontera y seguridad en el Edge Runtime de Vercel. Gestiona el ciclo de vida
 * de la solicitud entrante, inyectando trazabilidad forense distribuida, detectando la
 * localización lingüística y aplicando políticas de inspección anti-automatización.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad y Rendimiento) y ADR 0027.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { InitializeRoutingContext } from './atomic/InitializeRoutingContext';
import { EDGE_ROUTING_SENSORS_PIPELINE } from './constants/RoutingSensorRegistry';

const ROUTING_ORCHESTRATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'ROUTING_EDGE_ORCHESTRATOR',
);

const EDGE_PIPELINE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_EDGE_PIPELINE_TRANSACTION',
);

const normalizeOrchestratorFailureAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  return MapHttpErrorToException(500, 'EDGE_ORCHESTRATION_COLLAPSE', {
    originalErrorLiteral:
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError),
    correlationIdentifier,
  });
};

/**
 * Ejecuta la canalización de inspección perimetral sobre la solicitud entrante en el Edge.
 * Implementa evaluación secuencial con capacidad de interrupción inmediata (Short-circuit).
 *
 * @param incomingRequestSnapshot - Solicitud física entrante capturada por el interceptor de red.
 * @param correlationIdentifierFallback - Identificador de correlación opcional para trazabilidad distribuida.
 * @returns {Promise<NextResponse>} Respuesta procesada, redirigida o autorizada con cabeceras forenses.
 */
export const GlobalRequestOrchestrator = async (
  incomingRequestSnapshot: NextRequest,
  correlationIdentifierFallback?: string,
): Promise<NextResponse> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback ??
      incomingRequestSnapshot.headers.get('x-floripa-correlation-id') ??
      undefined,
  );

  return await TraceExecutionTime(
    ROUTING_ORCHESTRATOR_MODULE_IDENTIFIER,
    EDGE_PIPELINE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const routingContextSnapshot = InitializeRoutingContext(
          incomingRequestSnapshot,
          correlationIdentifier,
        );

        for (const executeSensorAction of EDGE_ROUTING_SENSORS_PIPELINE) {
          const sensorResponseSignal = await executeSensorAction(
            incomingRequestSnapshot,
            routingContextSnapshot,
          );

          if (sensorResponseSignal) {
            sensorResponseSignal.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);
            return sensorResponseSignal;
          }
        }

        const authorizedResponseSignal = NextResponse.next();
        authorizedResponseSignal.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);
        authorizedResponseSignal.headers.set(
          'X-Floripa-Detected-Locale',
          routingContextSnapshot.detectedLocale,
        );

        return authorizedResponseSignal;
      } catch (caughtExecutionError: unknown) {
        const normalizedException = normalizeOrchestratorFailureAction(
          caughtExecutionError,
          correlationIdentifier,
        );

        ReportForensicException(normalizedException, correlationIdentifier);

        return new NextResponse('INTERNAL_SERVICE_RELIABILITY_FAULT', {
          status: normalizedException.httpStatusCodeNumeric,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
        });
      }
    },
  );
};
