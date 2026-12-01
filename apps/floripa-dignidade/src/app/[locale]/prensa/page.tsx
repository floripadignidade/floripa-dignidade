/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/page.tsx
 * @section Press & Voice Domain - Localized Press Room Page (Orchestrator)
 * @description Página localizada de Prensa & Voz Dignidade (`/pt-BR/prensa`, `/es-ES/prensa`,
 * `/en-US/prensa`). Valida `[locale]` contra `@floripa-dignidade/contracts`, carga su
 * diccionario bajo cascada resiliente ADR 0030, mide latencia con `TraceExecutionTime`,
 * emite telemetría SRE y enlaza sin 404 con Transparencia y boletines públicos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029 / ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179, ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Mail, Newspaper, ShieldCheck } from 'lucide-react';

import { SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { PrensaBriefingsGrid } from './components/PrensaBriefingsGrid';
import { PrensaEditorialKitBanner } from './components/PrensaEditorialKitBanner';
import { BuildPrensaPageMetadata } from './logic/BuildPrensaPageMetadata';
import { LoadPrensaPageDictionary } from './logic/LoadPrensaPageDictionary';

const PAGE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'PRESS_VOICE_PAGE_ORCHESTRATOR',
);
const RENDER_PAGE_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('RENDER_PRESS_VOICE_PAGE');
const PAGE_RENDERED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PRESS_VOICE_PAGE_RENDERED',
);

interface IPrensaPageProperties {
  readonly params: Promise<{ readonly locale: string }>;
}

/**
 * Genera dinámicamente los metadatos SEO y `hreflang` para `/[locale]/prensa`.
 */
export async function generateMetadata(
  propertiesSnapshot: IPrensaPageProperties,
): Promise<Metadata> {
  const { locale: rawLocaleIdentifierLiteral } = await propertiesSnapshot.params;
  return await BuildPrensaPageMetadata(rawLocaleIdentifierLiteral);
}

/**
 * Renderiza la sala de prensa localizada y comunicados cívicos verificados.
 */
export default async function PrensaPage(
  propertiesSnapshot: IPrensaPageProperties,
): Promise<React.JSX.Element> {
  const { locale: rawLocaleIdentifierLiteral } = await propertiesSnapshot.params;
  const localeValidationResult = SupportedLocaleSchema.safeParse(rawLocaleIdentifierLiteral);

  if (!localeValidationResult.success) {
    notFound();
  }

  const validatedLocaleIdentifier = localeValidationResult.data;
  const correlationIdentifier = GenerateCorrelationIdentifier();

  return await TraceExecutionTime(
    PAGE_MODULE_IDENTIFIER,
    RENDER_PAGE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<React.JSX.Element> => {
      const dictionarySnapshot = await LoadPrensaPageDictionary(validatedLocaleIdentifier);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: PAGE_MODULE_IDENTIFIER,
        operationCodeLiteral: PAGE_RENDERED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Página de Prensa & Voz renderizada en [${validatedLocaleIdentifier}].`,
        semanticIntentTag: 'UI_PRESS_VOICE_VISIT',
        contextMetadataSnapshot: Object.freeze({
          localeCodeLiteral: validatedLocaleIdentifier,
          briefingsCountQuantity: dictionarySnapshot.featuredBriefings.briefingsCollection.length,
        }),
      });

      return (
        <main className="flex-grow flex flex-col items-center justify-start relative px-4 py-16 lg:py-24 overflow-x-hidden">
          <section className="max-w-4xl w-full text-center mb-16">
            <div className="inline-flex items-center gap-2 px-5 py-2 mb-6 rounded-full bg-navy-50 border border-navy-100 text-navy-950 text-xs font-black uppercase tracking-[0.18em]">
              <Newspaper size={16} aria-hidden="true" />
              <span>{dictionarySnapshot.hero.badgeLabelLiteral}</span>
            </div>

            <h1 className="text-4xl lg:text-6xl font-black font-display text-navy-950 leading-tight mb-6 tracking-tighter">
              {dictionarySnapshot.hero.headlineMainLiteral}{' '}
              <span className="italic text-amber-900 underline decoration-amber-500 decoration-4 underline-offset-8">
                {dictionarySnapshot.hero.headlineAccentLiteral}
              </span>
            </h1>

            <p className="text-lg lg:text-xl text-slate-700 leading-relaxed font-medium max-w-3xl mx-auto">
              {dictionarySnapshot.hero.leadDescriptionLiteral}
            </p>
          </section>

          <PrensaBriefingsGrid
            featuredBriefingsDictionary={dictionarySnapshot.featuredBriefings}
            activeLocaleLiteral={validatedLocaleIdentifier}
          />

          <PrensaEditorialKitBanner pressKitDictionary={dictionarySnapshot.pressKit} />

          <section className="max-w-3xl w-full flex flex-col sm:flex-row gap-5 justify-center items-center">
            <GlobalActionButton
              visualIntentConfigurationLiteral="CONVERSION"
              isPolymorphicBoolean={true}
              actionIdentifierLiteral="PRENSA_OPEN_TRANSPARENCY"
              forensicTestIdentifier="PRENSA_OPEN_TRANSPARENCY_CTA"
              externalClassName="w-full sm:w-auto text-base px-8 py-4"
            >
              <Link href={{ pathname: `/${validatedLocaleIdentifier}/transparencia` }}>
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                <span>{dictionarySnapshot.actions.primaryCtaLabelLiteral}</span>
              </Link>
            </GlobalActionButton>

            <GlobalActionButton
              visualIntentConfigurationLiteral="OUTLINE"
              isPolymorphicBoolean={true}
              actionIdentifierLiteral="PRENSA_SUBSCRIBE_ALERTS"
              forensicTestIdentifier="PRENSA_SUBSCRIBE_ALERTS_CTA"
              externalClassName="w-full sm:w-auto text-base px-8 py-4 bg-white"
            >
              <Link
                href={{
                  pathname: `/${validatedLocaleIdentifier}`,
                  hash: 'conversion-headline',
                }}
              >
                <Mail className="w-5 h-5 text-navy-900" aria-hidden="true" />
                <span>{dictionarySnapshot.actions.secondaryCtaLabelLiteral}</span>
              </Link>
            </GlobalActionButton>
          </section>
        </main>
      );
    },
  );
}
