/**
 * @file apps/floripa-dignidade/src/app/page.tsx
 * @section Application Shell - Root Entrypoint Redirector
 * @description Punto de entrada raíz (`/`) encargado de detectar el idioma preferido del
 * visitante desde `Accept-Language` y redirigir hacia `/${detectedLocaleIdentifier}`
 * manteniendo `redirect()` fuera de bloques `try/catch`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { DetermineDeviceLocale } from '@floripa-dignidade/routing';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const ROOT_ENTRY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('ROOT_ENTRY_REDIRECTOR');
const ROOT_REDIRECT_OPERATION_CODE = OperationCodeSchema.parse('ROOT_ENTRY_LOCALE_NEGOTIATION');

/**
 * Página raíz (`/`) encargada de negociar el idioma inicial y redirigir al portal localizado.
 */
export default async function RootRedirectPage() {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const incomingHeaders = await headers();
  const acceptLanguageHeaderLiteral = incomingHeaders.get('accept-language');

  const detectedLocaleIdentifier = DetermineDeviceLocale(acceptLanguageHeaderLiteral);

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: ROOT_ENTRY_MODULE_IDENTIFIER,
    operationCodeLiteral: ROOT_REDIRECT_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Enrutamiento inicial desde raíz hacia [${detectedLocaleIdentifier}].`,
    semanticIntentTag: 'ROOT_ENTRY_LOCALE_NEGOTIATION',
    contextMetadataSnapshot: Object.freeze({
      detectedLocaleIdentifier,
    }),
  });

  redirect(`/${detectedLocaleIdentifier}`);
}
