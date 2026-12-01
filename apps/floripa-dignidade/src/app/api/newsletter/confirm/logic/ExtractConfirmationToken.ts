/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/confirm/logic/ExtractConfirmationToken.ts
 * @section Newsletter Logic - Token Extraction (Atom)
 * @description Extrae y valida el formato UUID v4 del token de confirmación Double Opt-In
 * propagando correlación SRE en caso de rechazo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const ConfirmationQuerySchema = z
  .object({
    token: z.string().trim().uuid({ message: 'INVALID_TOKEN_FORMAT' }),
  })
  .readonly();

/**
 * Extrae el token UUID de confirmación desde los parámetros de búsqueda URL.
 *
 * @param searchParametersSnapshot - Parámetros URLSearchParams de la petición GET.
 * @param correlationIdentifierFallback - UUID v4 opcional de correlación distribuida.
 * @returns {string} Token UUID v4 validado.
 * @throws {ValidationException} Si el token falta o posee formato inválido.
 */
export const ExtractConfirmationToken = (
  searchParametersSnapshot: URLSearchParams,
  correlationIdentifierFallback?: string,
): string => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const rawTokenLiteral = searchParametersSnapshot.get('token');

  const validationResult = ConfirmationQuerySchema.safeParse({
    token: rawTokenLiteral,
  });

  if (!validationResult.success) {
    const validationException = new ValidationException('TOKEN_DE_CONFIRMACION_INVALIDO', {
      validationIssuesCollection: validationResult.error.flatten(),
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return validationResult.data.token;
};
