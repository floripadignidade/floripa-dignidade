/**
 * @file apps/floripa-dignidade/src/app/[locale]/newsletter/welcome/page.tsx
 * @section Newsletter Welcome Page - Localized Conversion Confirmation
 * @description Vista localizada de éxito tras confirmar el enlace Double Opt-In.
 * Conecta tarjetas navegables hacia `/prensa` y `/observatorio/gastos-publicos`, usa
 * `externalClassName` en `GlobalActionButton` y emite telemetría SRE conforme.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179, ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LineChart, Newspaper } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { SuccessCheckmark } from './components/SuccessCheckmark';
import { SupportResourceCard } from './components/SupportResourceCard';
import { LoadNewsletterWelcomeDictionary } from './logic/LoadNewsletterWelcomeDictionary';

interface INewsletterWelcomePageProperties {
  readonly params: Promise<{ readonly locale: string }>;
}

const WELCOME_PAGE_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('NEWSLETTER_WELCOME_PAGE');
const RENDER_TRACE_OPERATION_CODE = OperationCodeSchema.parse('RENDER_WELCOME_CONVERSION_PAGE');
const EXPOSURE_LOG_OPERATION_CODE = OperationCodeSchema.parse('WELCOME_PAGE_EXPOSED');

export const generateMetadata = async ({
  params,
}: INewsletterWelcomePageProperties): Promise<Metadata> => {
  const { locale: requestedLocaleCandidate } = await params;
  const localeValidation = SupportedLocaleSchema.safeParse(requestedLocaleCandidate);
  const resolvedLocale = localeValidation.success
    ? localeValidation.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const localizedDictionary = await LoadNewsletterWelcomeDictionary(resolvedLocale);

  return {
    title: `${localizedDictionary.metadata.pageTitleLiteral} | Floripa Dignidade`,
    robots: { index: false, follow: false },
  };
};

/**
 * Vista de confirmación exitosa de suscripción al boletín informativo ciudadano.
 */
export default async function NewsletterWelcomePage({ params }: INewsletterWelcomePageProperties) {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const { locale: requestedLocaleCandidate } = await params;

  const localeValidationResult = SupportedLocaleSchema.safeParse(requestedLocaleCandidate);
  const validatedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  return await TraceExecutionTime(
    WELCOME_PAGE_MODULE_IDENTIFIER,
    RENDER_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async () => {
      const localizedDictionary = await LoadNewsletterWelcomeDictionary(validatedLocaleLiteral);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: WELCOME_PAGE_MODULE_IDENTIFIER,
        operationCodeLiteral: EXPOSURE_LOG_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Página de bienvenida renderizada para [${validatedLocaleLiteral}].`,
        semanticIntentTag: 'NEWSLETTER_CONVERSION_COMPLETED',
        contextMetadataSnapshot: Object.freeze({
          localeIdentifier: validatedLocaleLiteral,
        }),
      });

      return (
        <div className="container-standard flex min-h-[85vh] flex-col items-center justify-center py-16">
          <div className="w-full max-w-2xl text-center">
            <div className="mb-8">
              <SuccessCheckmark />
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl">
              {localizedDictionary.hero.headlineLiteral}
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              {localizedDictionary.hero.descriptionLiteral}
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <GlobalActionButton
                visualIntentConfigurationLiteral="CONVERSION"
                actionIdentifierLiteral="WELCOME_PRIMARY_TRANSPARENCY_CTA"
                isPolymorphicBoolean={true}
                externalClassName="w-full sm:w-auto font-bold shadow-lg"
              >
                <Link href={{ pathname: `/${validatedLocaleLiteral}/transparencia` }}>
                  {localizedDictionary.actions.primaryActionLabelLiteral}
                </Link>
              </GlobalActionButton>

              <GlobalActionButton
                visualIntentConfigurationLiteral="OUTLINE"
                actionIdentifierLiteral="WELCOME_SECONDARY_HOME_CTA"
                isPolymorphicBoolean={true}
                externalClassName="w-full sm:w-auto font-semibold"
              >
                <Link href={{ pathname: `/${validatedLocaleLiteral}` }}>
                  {localizedDictionary.actions.secondaryActionLabelLiteral}
                </Link>
              </GlobalActionButton>
            </div>
          </div>

          <div className="mt-20 grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
            <SupportResourceCard
              iconNode={<Newspaper className="h-6 w-6" />}
              headlineLiteral={localizedDictionary.supportSection.newsHeadlineLiteral}
              descriptionLiteral={localizedDictionary.supportSection.newsDescriptionLiteral}
              targetHrefLiteral={`/${validatedLocaleLiteral}/prensa`}
            />

            <SupportResourceCard
              iconNode={<LineChart className="h-6 w-6" />}
              headlineLiteral={localizedDictionary.supportSection.dataHeadlineLiteral}
              descriptionLiteral={localizedDictionary.supportSection.dataDescriptionLiteral}
              targetHrefLiteral={`/${validatedLocaleLiteral}/observatorio/gastos-publicos`}
            />
          </div>
        </div>
      );
    },
  );
}
