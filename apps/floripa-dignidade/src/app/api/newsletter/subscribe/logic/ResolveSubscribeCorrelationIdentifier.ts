/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/subscribe/logic/ResolveSubscribeCorrelationIdentifier.ts
 * @section Newsletter Gateway Logic - Correlation Identifier Resolver (Atom)
 * @description Átomo encargado de extraer de las cabeceras HTTP la clave entrante
 * `x-floripa-correlation-id` y delegar su validación nominal y respaldo UUID v4 en
 * `ResolveCorrelationIdentifier` (`@floripa-dignidade/telemetry`) para preservar la
 * trazabilidad distribuida entre el cliente y el Edge Runtime.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Compatible).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Observabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const CORRELATION_HEADER_NAME_LITERAL = 'x-floripa-correlation-id';

/**
 * Resuelve un identificador de correlación nominal válido a partir de las cabeceras HTTP.
 *
 * @param incomingHeaders - Cabeceras de la solicitud HTTP recibida en el Edge Gateway.
 * @returns {CorrelationIdentifier} Identificador UUID v4 validado y sellado nominalmente.
 */
export const ResolveSubscribeCorrelationIdentifier = (
  incomingHeaders: Headers,
): CorrelationIdentifier =>
  ResolveCorrelationIdentifier(incomingHeaders.get(CORRELATION_HEADER_NAME_LITERAL));
