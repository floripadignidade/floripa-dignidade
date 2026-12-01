/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/subscribe/route.ts
 * @section API Route Handler - Newsletter Subscription Gateway
 * @description Orquestador Edge para el inicio del flujo Double Opt-In de suscripción
 * ciudadana, con protección de origen/cuota IP, propagación de `correlationIdentifier`
 * hacia `ProcessNewsletterSubscriptionRequest` y contención segura de fallos `5xx`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { ProcessNewsletterSubscriptionRequest } from '@floripa-dignidade/newsletter';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../_shared/EdgeIngestSecurityGuard';
import { BuildSubscriptionSuccessResponse } from './logic/BuildSubscriptionSuccessResponse';
import { ExtractIncomingSubscriptionPayload } from './logic/ExtractIncomingSubscriptionPayload';
import { HandleSubscriptionGatewayError } from './logic/HandleSubscriptionGatewayError';
import { ResolveSubscribeCorrelationIdentifier } from './logic/ResolveSubscribeCorrelationIdentifier';

/** Ejecución Stateless en Edge Runtime de Vercel para latencia mínima. */
export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'API_NEWSLETTER_SUBSCRIBE_GATEWAY',
);
const GATEWAY_ORCHESTRATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GATEWAY_SUBSCRIBE_OPERATION',
);
const GATEWAY_ACCEPTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'NEWSLETTER_SUBSCRIPTION_ACCEPTED',
);

/**
 * Manejador POST: Protege origen/cuota IP, valida payload y dispara verificación Double Opt-In.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP POST entrante desde el formulario ciudadano.
 * @returns {Promise<NextResponse>} Respuesta JSON `202` o error normalizado con correlación.
 */
export const POST = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveSubscribeCorrelationIdentifier(
    incomingRequestSnapshot.headers,
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'newsletter-subscribe',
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
        const requestPayloadSnapshot = await ExtractIncomingSubscriptionPayload(
          incomingRequestSnapshot,
          correlationIdentifier,
        );

        const domainTransactionIdentifier = await ProcessNewsletterSubscriptionRequest(
          requestPayloadSnapshot,
          correlationIdentifier,
        );

        const successResponsePayload = BuildSubscriptionSuccessResponse(
          domainTransactionIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          operationCodeLiteral: GATEWAY_ACCEPTED_OPERATION_CODE,
          correlationIdentifier: domainTransactionIdentifier,
          messageContentLiteral:
            'Solicitud de suscripción al boletín aceptada y enviada al flujo de verificación.',
          semanticIntentTag: 'NEWSLETTER_GATEWAY_ACCEPTED',
          contextMetadataSnapshot: Object.freeze({
            domainTransactionIdentifier,
            httpStatusCodeNumeric: 202,
          }),
        });

        return NextResponse.json(successResponsePayload, {
          status: 202,
          headers: {
            'Cache-Control': 'no-store',
            'X-Floripa-Correlation-ID': domainTransactionIdentifier,
          },
        });
      } catch (caughtExecutionError: unknown) {
        return HandleSubscriptionGatewayError({
          caughtExecutionError,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier,
        });
      }
    },
  );
};
