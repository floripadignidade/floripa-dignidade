/**
 * @file apps/floripa-dignidade/src/app/[locale]/page.tsx
 * @section Frontpage Page - Localized Main Entry Orchestrator
 * @description Orquestador Server-Side de la página principal localizada `/[locale]`.
 * Resuelve diccionarios en paralelo bajo cascada resiliente de 5 niveles y ensambla
 * `FrontpageHero`, `ValuePropositionGrid` y `NewsletterConversionZone`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Metadata } from 'next';

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { BuildFrontpageMetadata } from './logic/BuildFrontpageMetadata';
import { ResolveFrontpageInMemoryFallback } from './logic/FrontpageFallbackDictionaries';
import { LoadFrontpageDictionaries } from './logic/LoadFrontpageDictionaries';
import { FrontpageHero } from './sections/FrontpageHero';
import { NewsletterConversionZone } from './sections/NewsletterConversionZone';
import { ValuePropositionGrid } from './sections/ValuePropositionGrid';

interface ILocalizedFrontpageProperties {
  readonly params: Promise<{ readonly locale: string }>;
}

const FRONTPAGE_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('FRONTPAGE_PAGE_ORCHESTRATOR');
const FRONTPAGE_TRACE_OPERATION_CODE = OperationCodeSchema.parse('RENDER_LOCALIZED_FRONTPAGE');
const FRONTPAGE_RECOVERY_OPERATION_CODE = OperationCodeSchema.parse('FRONTPAGE_EMERGENCY_RECOVERY');

export const generateMetadata = async ({
  params,
}: ILocalizedFrontpageProperties): Promise<Metadata> => {
  const { locale: requestedLocaleCandidate } = await params;
  return await BuildFrontpageMetadata(requestedLocaleCandidate);
};

/**
 * Orquestador RSC de la portada principal localizada con inmunidad ante fallos de diccionario.
 */
export default async function LocalizedFrontpage({ params }: ILocalizedFrontpageProperties) {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const { locale: requestedLocaleCandidate } = await params;

  const localeValidationResult = SupportedLocaleSchema.safeParse(requestedLocaleCandidate);
  const validatedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  return await TraceExecutionTime(
    FRONTPAGE_MODULE_IDENTIFIER,
    FRONTPAGE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async () => {
      let dictionaryBundle;

      try {
        dictionaryBundle = await LoadFrontpageDictionaries(validatedLocaleLiteral);
      } catch (caughtLoadError: unknown) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: FRONTPAGE_MODULE_IDENTIFIER,
          operationCodeLiteral: FRONTPAGE_RECOVERY_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Fallo inesperado cargando diccionarios de portada; activado respaldo en memoria.',
          semanticIntentTag: 'FRONTPAGE_RESILIENT_RECOVERY',
          contextMetadataSnapshot: Object.freeze({
            validatedLocaleLiteral,
            errorTraceLiteral:
              caughtLoadError instanceof Error ? caughtLoadError.message : String(caughtLoadError),
          }),
        });

        dictionaryBundle = ResolveFrontpageInMemoryFallback(validatedLocaleLiteral);
      }

      const { localizedContent, newsletterUi } = dictionaryBundle;

      return (
        <div className="flex flex-col">
          <FrontpageHero
            activeLocaleIdentifier={validatedLocaleLiteral}
            badgeLabelLiteral={localizedContent.hero.badgeLabelLiteral}
            headlineMainLiteral={localizedContent.hero.headlineMainLiteral}
            headlineAccentLiteral={localizedContent.hero.headlineAccentLiteral}
            descriptionLiteral={localizedContent.hero.descriptionLiteral}
            primaryActionLabelLiteral={localizedContent.hero.primaryActionLabelLiteral}
            secondaryActionLabelLiteral={localizedContent.hero.secondaryActionLabelLiteral}
          />

          <ValuePropositionGrid
            sectionAriaLabelLiteral={localizedContent.featuresSectionAriaLabelLiteral}
            featuresCollection={localizedContent.features}
          />

          <NewsletterConversionZone
            activeLocaleIdentifier={validatedLocaleLiteral}
            badgeLabelLiteral={localizedContent.newsletter.badgeLabelLiteral}
            sectionHeadlineLiteral={localizedContent.newsletter.sectionHeadlineLiteral}
            sectionDescriptionLiteral={localizedContent.newsletter.sectionDescriptionLiteral}
            newsletterFormLabels={newsletterUi.labels}
            newsletterFormMessages={newsletterUi.messages}
            newsletterFormValidation={newsletterUi.validation}
          />
        </div>
      );
    },
  );
}
