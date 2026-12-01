/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/subscribe/logic/ExtractIncomingSubscriptionPayload.ts
 * @section Newsletter Logic - Request Extraction (Atom)
 * @description Extrae y valida cuotas anti-DoS (`16 KiB` UTF-8) para el cuerpo JSON
 * recibido en `/api/newsletter/subscribe` reutilizando `ReadBoundedJsonBody`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ReadBoundedJsonBody } from '../../../_shared/ReadBoundedJsonBody';

const EXTRACTOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'NEWSLETTER_SUBSCRIBE_PAYLOAD_EXTRACTOR',
);
const REJECTION_OPERATION_CODE = OperationCodeSchema.parse('NEWSLETTER_SUBSCRIBE_PAYLOAD_REJECTED');
const MAXIMUM_NEWSLETTER_BODY_BYTES_QUANTITY = 16_384;

/**
 * Extrae el contenido JSON acotado de la solicitud entrante de suscripción.
 *
 * @param incomingRequest - Solicitud HTTP POST entrante.
 * @param correlationIdentifierFallback - UUID v4 opcional de correlación distribuida.
 * @returns {Promise<unknown>} Payload crudo validado por tamaño y sintaxis JSON.
 */
export const ExtractIncomingSubscriptionPayload = async (
  incomingRequest: Request,
  correlationIdentifierFallback?: string,
): Promise<unknown> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  try {
    return await ReadBoundedJsonBody({
      incomingRequest,
      maximumRawBodyBytesQuantity: MAXIMUM_NEWSLETTER_BODY_BYTES_QUANTITY,
      errorCodePrefixLiteral: 'NEWSLETTER_SUBSCRIBE',
      moduleIdentifierLiteral: EXTRACTOR_MODULE_IDENTIFIER,
      rejectionOperationCode: REJECTION_OPERATION_CODE,
      semanticIntentTag: 'NEWSLETTER_PAYLOAD_VALIDATION_WARNING',
      correlationIdentifier,
    });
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
