/**
 * @file apps/floripa-dignidade/src/app/api/whatsapp/webhook/logic/ExecuteWhatsAppVerificationRequest.ts
 * @section WhatsApp Webhook Logic - Verification Request Handler (Atom)
 * @description Valida la solicitud GET de suscripción enviada por Meta Developers contra
 * `WHATSAPP_VERIFY_TOKEN` en tiempo constante retornando el desafío oficial con correlación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Node.js Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  type CorrelationIdentifier,
  type ModuleIdentifier,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import { EmitWhatsAppGatewayTelemetry } from './EmitWhatsAppGatewayTelemetry';
import { ValidateWhatsAppHandshake } from './ValidateWhatsAppHandshake';

export interface IExecuteWhatsAppVerificationParameters {
  readonly searchParameters: URLSearchParams;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const VERIFICATION_SUCCESS_CODE = OperationCodeSchema.parse('WEBHOOK_VERIFICATION_SUCCESS');
const VERIFICATION_REJECTED_CODE = OperationCodeSchema.parse('WEBHOOK_VERIFICATION_REJECTED');

/**
 * Ejecuta la verificación en tiempo constante del token del webhook y responde `hub.challenge`.
 *
 * @param parametersSnapshot - Parámetros de consulta URL, módulo y correlación forense.
 * @returns {Promise<NextResponse>} Respuesta `200` con el desafío o `403` ante token inválido.
 */
export const ExecuteWhatsAppVerificationRequest = async (
  parametersSnapshot: IExecuteWhatsAppVerificationParameters,
): Promise<NextResponse> => {
  const { searchParameters, gatewayModuleIdentifier, correlationIdentifier } = parametersSnapshot;

  const { WHATSAPP_VERIFY_TOKEN: systemVerifyTokenSecret } =
    await ValidateEnvironmentContract(correlationIdentifier);

  const { isAuthorizedBoolean, challengeLiteral } = ValidateWhatsAppHandshake(
    searchParameters,
    systemVerifyTokenSecret,
  );

  if (isAuthorizedBoolean && challengeLiteral) {
    EmitWhatsAppGatewayTelemetry({
      severityLevelLiteral: 'INFO',
      gatewayModuleIdentifier,
      operationCodeLiteral: VERIFICATION_SUCCESS_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Canal de Meta WhatsApp verificado y nominal.',
      semanticIntentTag: 'WEBHOOK_VERIFICATION_CONFIRMED',
      contextMetadataSnapshot: Object.freeze({
        httpStatusCodeNumeric: 200,
      }),
    });

    return new NextResponse(challengeLiteral, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    });
  }

  EmitWhatsAppGatewayTelemetry({
    severityLevelLiteral: 'WARNING',
    gatewayModuleIdentifier,
    operationCodeLiteral: VERIFICATION_REJECTED_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Intento de suscripción de Webhook rechazado por token inválido.',
    semanticIntentTag: 'SECURITY_WEBHOOK_VERIFICATION_REJECTED',
    contextMetadataSnapshot: Object.freeze({
      httpStatusCodeNumeric: 403,
      hasChallengeParameterBoolean: Boolean(challengeLiteral),
    }),
  });

  return new NextResponse('FORBIDDEN_SIGNAL', {
    status: 403,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
  });
};
