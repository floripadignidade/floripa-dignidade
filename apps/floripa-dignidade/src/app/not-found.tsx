/**
 * @file apps/floripa-dignidade/src/app/not-found.tsx
 * @section Global Error Boundary - Localized 404 Not Found Page
 * @description Renderiza una página HTTP 404 real, localizada y accesible (WCAG 2.2 AAA)
 * sin redirigir con `307`, emitiendo telemetría SRE conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Technical SEO).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { headers } from 'next/headers';
import Link from 'next/link';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import { DetermineDeviceLocale } from '@floripa-dignidade/routing';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

interface INotFoundCopy {
  readonly codeBadgeLiteral: string;
  readonly headlineLiteral: string;
  readonly descriptionLiteral: string;
  readonly homeCtaLabelLiteral: string;
  readonly transparencyCtaLabelLiteral: string;
}

const NOT_FOUND_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('APP_ROOT_NOT_FOUND_BOUNDARY');
const NOT_FOUND_OPERATION_CODE = OperationCodeSchema.parse('NOT_FOUND_404_RENDERED');

const DEFAULT_NOT_FOUND_COPY: INotFoundCopy = {
  codeBadgeLiteral: 'Erro 404 • Recurso não encontrado',
  headlineLiteral: 'Esta página não foi encontrada no portal',
  descriptionLiteral:
    'O endereço solicitado pode ter sido movido ou não existe. Você pode retornar à página inicial ou consultar o Jornal de Transparência.',
  homeCtaLabelLiteral: 'Voltar para o Início',
  transparencyCtaLabelLiteral: 'Abrir Transparência Ativa',
};

const NOT_FOUND_COPY_BY_BASE_LANGUAGE_MAP: ReadonlyMap<string, INotFoundCopy> = new Map<
  string,
  INotFoundCopy
>([
  ['pt', DEFAULT_NOT_FOUND_COPY],
  [
    'es',
    {
      codeBadgeLiteral: 'Error 404 • Recurso no encontrado',
      headlineLiteral: 'Esta página no existe en el portal',
      descriptionLiteral:
        'La dirección solicitada pudo haber cambiado o no está disponible. Puedes volver al inicio o consultar el Periódico de Transparencia.',
      homeCtaLabelLiteral: 'Volver al Inicio',
      transparencyCtaLabelLiteral: 'Abrir Transparencia Activa',
    },
  ],
  [
    'en',
    {
      codeBadgeLiteral: 'Error 404 • Resource not found',
      headlineLiteral: 'This page could not be found',
      descriptionLiteral:
        'The requested address may have moved or is unavailable. You can return to the home page or explore the Transparency Gazette.',
      homeCtaLabelLiteral: 'Back to Home',
      transparencyCtaLabelLiteral: 'Open Transparency Gazette',
    },
  ],
]);

const resolveNotFoundLocaleAction = async (): Promise<TSupportedLocale> => {
  const incomingHeaders = await headers();
  const activeLocaleHeader = incomingHeaders.get('x-floripa-active-locale');
  const activeLocaleValidation = SupportedLocaleSchema.safeParse(activeLocaleHeader);
  if (activeLocaleValidation.success) {
    return activeLocaleValidation.data;
  }

  return DetermineDeviceLocale(incomingHeaders.get('accept-language')) ?? DEFAULT_LOCALE_IDENTIFIER;
};

/**
 * Vista global 404 localizada con enlaces de recuperación para ciudadanía y buscadores.
 */
export default async function GlobalNotFoundPage() {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const resolvedLocaleIdentifier = await resolveNotFoundLocaleAction();
  const baseLanguageLiteral = resolvedLocaleIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  const copySnapshot =
    NOT_FOUND_COPY_BY_BASE_LANGUAGE_MAP.get(baseLanguageLiteral) ?? DEFAULT_NOT_FOUND_COPY;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: NOT_FOUND_MODULE_IDENTIFIER,
    operationCodeLiteral: NOT_FOUND_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Página 404 renderizada para idioma [${resolvedLocaleIdentifier}].`,
    semanticIntentTag: 'SEO_TRUE_404_BOUNDARY',
    contextMetadataSnapshot: Object.freeze({
      resolvedLocaleIdentifier,
    }),
  });

  return (
    <main className="container-standard flex min-h-[75vh] flex-col items-center justify-center py-20 text-center">
      <span className="mb-4 inline-flex items-center rounded-full border border-navy-900/15 bg-navy-900/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900">
        {copySnapshot.codeBadgeLiteral}
      </span>

      <h1 className="text-balance font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-5xl">
        {copySnapshot.headlineLiteral}
      </h1>

      <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
        {copySnapshot.descriptionLiteral}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href={{ pathname: `/${resolvedLocaleIdentifier}` }}
          className="touch-target-min inline-flex items-center justify-center rounded-lg bg-navy-900 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-navy-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-500"
        >
          {copySnapshot.homeCtaLabelLiteral}
        </Link>

        <Link
          href={{ pathname: `/${resolvedLocaleIdentifier}/transparencia` }}
          className="touch-target-min inline-flex items-center justify-center rounded-lg border-2 border-navy-900/20 bg-white px-6 py-3 text-sm font-bold text-navy-900 transition-colors hover:border-navy-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-500"
        >
          {copySnapshot.transparencyCtaLabelLiteral}
        </Link>
      </div>
    </main>
  );
}
