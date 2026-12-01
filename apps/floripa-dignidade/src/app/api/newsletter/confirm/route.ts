/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/confirm/route.ts
 * @section API Route Handler - Newsletter Confirmation Gateway
 * @description Orquestador Edge para la confirmación Double Opt-In de suscripciones
 * ciudadanas, con trazabilidad distribuida `X-Floripa-Correlation-ID` propagada hacia
 * `ActivateCloudSubscription` y redirección segura localizada.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { ActivateCloudSubscription } from '@floripa-dignidade/newsletter';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { CalculateConfirmationRedirect } from './logic/CalculateConfirmationRedirect';
import { ExtractConfirmationToken } from './logic/ExtractConfirmationToken';
import { HandleConfirmationGatewayError } from './logic/HandleConfirmationGatewayError';
import { ResolveConfirmationLocale } from './logic/ResolveConfirmationLocale';

/** Ejecución Stateless en Edge Runtime de Vercel para latencia mínima. */
export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('API_NEWSLETTER_CONFIRM_GATEWAY');
const GATEWAY_ORCHESTRATION_OPERATION_CODE = OperationCodeSchema.parse(
  'GATEWAY_CONFIRMATION_ORCHESTRATION',
);
const ACTIVATION_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('ACTIVATION_SUCCESS');
const ACTIVATION_FAILED_OPERATION_CODE = OperationCodeSchema.parse('ACTIVATION_FAILED');

/**
 * Manejador GET: Valida token, activa suscripción propagando correlación y redirige.
 *
 * @param incomingRequest - Solicitud HTTP GET entrante desde el enlace de verificación.
 * @returns {Promise<NextResponse>} Redirección localizada con cabecera de correlación.
 */
export const GET = async (incomingRequest: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequest.headers.get('x-floripa-correlation-id'),
  );
  const { searchParams } = new URL(incomingRequest.url);
  const resolvedLocaleIdentifier = ResolveConfirmationLocale(searchParams, incomingRequest.headers);

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    GATEWAY_ORCHESTRATION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const verificationTokenLiteral = ExtractConfirmationToken(
          searchParams,
          correlationIdentifier,
        );
        const activationResult = await ActivateCloudSubscription(
          verificationTokenLiteral,
          correlationIdentifier,
        );

        const targetRedirectUrl = CalculateConfirmationRedirect(
          activationResult,
          resolvedLocaleIdentifier,
          incomingRequest.url,
          correlationIdentifier,
        );

        const isActivationSuccessfulBoolean = activationResult.isActivationSuccessfulBoolean;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isActivationSuccessfulBoolean ? 'INFO' : 'WARNING',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          operationCodeLiteral: isActivationSuccessfulBoolean
            ? ACTIVATION_SUCCESS_OPERATION_CODE
            : ACTIVATION_FAILED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: `Resultado de activación procesado para [${resolvedLocaleIdentifier}].`,
          semanticIntentTag: isActivationSuccessfulBoolean
            ? 'NEWSLETTER_ACTIVATION_CONFIRMED'
            : 'NEWSLETTER_ACTIVATION_REJECTED',
          contextMetadataSnapshot: Object.freeze({
            resolvedLocaleIdentifier,
            isActivationSuccessfulBoolean,
          }),
        });

        const redirectResponse = NextResponse.redirect(targetRedirectUrl);
        redirectResponse.headers.set('Cache-Control', 'no-store');
        redirectResponse.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);

        return redirectResponse;
      } catch (caughtExecutionError: unknown) {
        return HandleConfirmationGatewayError({
          caughtExecutionError,
          resolvedLocaleIdentifier,
          requestUrlLiteral: incomingRequest.url,
          gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
          correlationIdentifier,
        });
      }
    },
  );
};
