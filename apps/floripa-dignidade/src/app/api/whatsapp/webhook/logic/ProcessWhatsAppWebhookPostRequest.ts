/**
 * @file apps/floripa-dignidade/src/app/api/whatsapp/webhook/logic/ProcessWhatsAppWebhookPostRequest.ts
 * @section WhatsApp Webhook Logic - Incoming Event Processor (Atom)
 * @description Orquesta la recepción POST de Meta WhatsApp: extracción de firma,
 * verificación HMAC-SHA256 propagando `correlationIdentifier`, parseo seguro y despacho
 * hacia `ProcessIncomingWhatsAppEvent` con reporte único de excepciones.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Node.js Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  type ModuleIdentifier,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';
import {
  ProcessIncomingWhatsAppEvent,
  ValidateMetaSignature,
} from '@floripa-dignidade/whatsapp-communication-service';

import { EmitWhatsAppGatewayTelemetry } from './EmitWhatsAppGatewayTelemetry';
import { ExtractWebhookSecurityHeaders } from './ExtractWebhookSecurityHeaders';
import { ParseWhatsAppEventPayload } from './ParseWhatsAppEventPayload';

export interface IProcessWhatsAppWebhookPostParameters {
  readonly incomingRequest: NextRequest;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const UNAUTHORIZED_ATTEMPT_CODE = OperationCodeSchema.parse('UNAUTHORIZED_WEBHOOK_ATTEMPT');
const EVENT_ACKNOWLEDGED_CODE = OperationCodeSchema.parse('WEBHOOK_EVENT_ACKNOWLEDGED');

const extractSecurityHeaderOrReportAction = (
  headers: Headers,
  correlationIdentifier: CorrelationIdentifier,
): string => {
  try {
    return ExtractWebhookSecurityHeaders(headers);
  } catch (caughtExecutionError: unknown) {
    if (caughtExecutionError instanceof Error && 'httpStatusCodeNumeric' in caughtExecutionError) {
      ReportForensicException(
        caughtExecutionError as Parameters<typeof ReportForensicException>[0],
        correlationIdentifier,
      );
    }
    throw caughtExecutionError;
  }
};

const parseEventPayloadOrReportAction = (
  rawRequestBodyLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): unknown => {
  try {
    return ParseWhatsAppEventPayload(rawRequestBodyLiteral);
  } catch (caughtExecutionError: unknown) {
    if (caughtExecutionError instanceof Error && 'httpStatusCodeNumeric' in caughtExecutionError) {
      ReportForensicException(
        caughtExecutionError as Parameters<typeof ReportForensicException>[0],
        correlationIdentifier,
      );
    }
    throw caughtExecutionError;
  }
};

/**
 * Autentica la firma HMAC-SHA256, parsea el evento entrante y dispara el procesamiento.
 *
 * @param parametersSnapshot - Solicitud HTTP POST, identificador del gateway y correlación.
 * @returns {Promise<NextResponse>} Respuesta `200` o `401` si la firma criptográfica falla.
 */
export const ProcessWhatsAppWebhookPostRequest = async (
  parametersSnapshot: IProcessWhatsAppWebhookPostParameters,
): Promise<NextResponse> => {
  const { incomingRequest, gatewayModuleIdentifier, correlationIdentifier } = parametersSnapshot;

  const xHubSignatureHeaderLiteral = extractSecurityHeaderOrReportAction(
    incomingRequest.headers,
    correlationIdentifier,
  );
  const rawRequestBodyLiteral = await incomingRequest.text();

  if (rawRequestBodyLiteral.trim().length === 0) {
    const emptyBodyException = MapHttpErrorToException(400, 'WHATSAPP_WEBHOOK_EMPTY_BODY', {
      correlationIdentifier,
    });
    ReportForensicException(emptyBodyException, correlationIdentifier);
    throw emptyBodyException;
  }

  const isIdentityLegitimateBoolean = await ValidateMetaSignature({
    rawRequestBodyLiteral,
    xHubSignatureHeaderLiteral,
    correlationIdentifier,
  });

  if (!isIdentityLegitimateBoolean) {
    EmitWhatsAppGatewayTelemetry({
      severityLevelLiteral: 'CRITICAL',
      gatewayModuleIdentifier,
      operationCodeLiteral: UNAUTHORIZED_ATTEMPT_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Fallo de firma criptográfica detectado en la frontera de WhatsApp.',
      semanticIntentTag: 'SECURITY_CRYPTOGRAPHIC_SIGNATURE_MISMATCH',
      contextMetadataSnapshot: Object.freeze({
        httpStatusCodeNumeric: 401,
      }),
    });

    return new NextResponse('UNAUTHORIZED_SIGNAL', {
      status: 401,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    });
  }

  const eventPayloadSnapshot = parseEventPayloadOrReportAction(
    rawRequestBodyLiteral,
    correlationIdentifier,
  );
  await ProcessIncomingWhatsAppEvent(eventPayloadSnapshot, correlationIdentifier);

  EmitWhatsAppGatewayTelemetry({
    severityLevelLiteral: 'INFO',
    gatewayModuleIdentifier,
    operationCodeLiteral: EVENT_ACKNOWLEDGED_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Evento ciudadano de WhatsApp autenticado y procesado nominalmente.',
    semanticIntentTag: 'WHATSAPP_WEBHOOK_EVENT_ACCEPTED',
    contextMetadataSnapshot: Object.freeze({
      httpStatusCodeNumeric: 200,
      payloadByteLengthQuantity: rawRequestBodyLiteral.length,
    }),
  });

  return new NextResponse('EVENT_ACKNOWLEDGED', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
  });
};
