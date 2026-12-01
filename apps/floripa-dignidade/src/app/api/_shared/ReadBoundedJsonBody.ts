/**
 * @file apps/floripa-dignidade/src/app/api/_shared/ReadBoundedJsonBody.ts
 * @section Edge Gateways - Bounded Anti-DoS JSON Body Reader
 * @description Utilitario compartido para lectura segura de cuerpos JSON bajo cota
 * estricta de bytes UTF-8 (`413`) y validación de cuerpo no vacío / sintaxis (`400`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & DRY).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
} from '@floripa-dignidade/telemetry';

export interface IReadBoundedJsonBodyParameters {
  readonly incomingRequest: Request;
  readonly maximumRawBodyBytesQuantity: number;
  readonly errorCodePrefixLiteral: string;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly rejectionOperationCode: OperationCode;
  readonly semanticIntentTag: string;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const UTF8_TEXT_ENCODER = new TextEncoder();

const emitRejectionSignalAction = (
  parametersSnapshot: IReadBoundedJsonBodyParameters,
  errorCodeLiteral: string,
  httpStatusCodeNumeric: number,
  metadataSnapshot: Readonly<Record<string, unknown>> = {},
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: parametersSnapshot.moduleIdentifierLiteral,
    operationCodeLiteral: parametersSnapshot.rejectionOperationCode,
    correlationIdentifier: parametersSnapshot.correlationIdentifier,
    messageContentLiteral: `Carga útil rechazada en frontera: [${errorCodeLiteral}].`,
    semanticIntentTag: parametersSnapshot.semanticIntentTag,
    contextMetadataSnapshot: Object.freeze({
      errorCodeLiteral,
      httpStatusCodeNumeric,
      ...metadataSnapshot,
    }),
  });
};

const readDeclaredContentLengthNumeric = (incomingHeaders: Headers): number | null => {
  const rawHeaderLiteral = incomingHeaders.get('content-length')?.trim() ?? '';
  if (!/^\d+$/.test(rawHeaderLiteral)) {
    return null;
  }

  const parsedByteLengthNumeric = Number.parseInt(rawHeaderLiteral, 10);
  return Number.isSafeInteger(parsedByteLengthNumeric) ? parsedByteLengthNumeric : null;
};

/**
 * Lee y parsea un cuerpo JSON HTTP aplicando verificación dual de tamaño (cabecera + UTF-8).
 *
 * @param parametersSnapshot - Configuración de cuota, prefijo de error y contexto SRE.
 * @returns {Promise<unknown>} Objeto JSON parseado listo para validación Zod.
 */
export const ReadBoundedJsonBody = async (
  parametersSnapshot: IReadBoundedJsonBodyParameters,
): Promise<unknown> => {
  const {
    incomingRequest,
    maximumRawBodyBytesQuantity,
    errorCodePrefixLiteral,
    correlationIdentifier,
  } = parametersSnapshot;

  const declaredByteLengthNumeric = readDeclaredContentLengthNumeric(incomingRequest.headers);
  if (
    declaredByteLengthNumeric !== null &&
    declaredByteLengthNumeric > maximumRawBodyBytesQuantity
  ) {
    const errorCodeLiteral = `${errorCodePrefixLiteral}_PAYLOAD_TOO_LARGE`;
    emitRejectionSignalAction(parametersSnapshot, errorCodeLiteral, 413, {
      declaredByteLengthNumeric,
    });
    throw MapHttpErrorToException(413, errorCodeLiteral, {
      declaredByteLengthNumeric,
      maximumAllowedBytesQuantity: maximumRawBodyBytesQuantity,
      correlationIdentifier,
    });
  }

  const rawBodyTextLiteral = await incomingRequest.text();
  const actualByteLengthQuantity = UTF8_TEXT_ENCODER.encode(rawBodyTextLiteral).byteLength;

  if (actualByteLengthQuantity > maximumRawBodyBytesQuantity) {
    const errorCodeLiteral = `${errorCodePrefixLiteral}_PAYLOAD_TOO_LARGE`;
    emitRejectionSignalAction(parametersSnapshot, errorCodeLiteral, 413, {
      actualByteLengthQuantity,
    });
    throw MapHttpErrorToException(413, errorCodeLiteral, {
      actualByteLengthQuantity,
      maximumAllowedBytesQuantity: maximumRawBodyBytesQuantity,
      correlationIdentifier,
    });
  }

  if (rawBodyTextLiteral.trim().length === 0) {
    const errorCodeLiteral = `${errorCodePrefixLiteral}_EMPTY_BODY`;
    emitRejectionSignalAction(parametersSnapshot, errorCodeLiteral, 400);
    throw MapHttpErrorToException(400, errorCodeLiteral, { correlationIdentifier });
  }

  try {
    return JSON.parse(rawBodyTextLiteral) as unknown;
  } catch {
    const errorCodeLiteral = `${errorCodePrefixLiteral}_MALFORMED_JSON`;
    emitRejectionSignalAction(parametersSnapshot, errorCodeLiteral, 400);
    throw MapHttpErrorToException(400, errorCodeLiteral, { correlationIdentifier });
  }
};
