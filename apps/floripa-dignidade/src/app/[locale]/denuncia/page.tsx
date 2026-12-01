/**
 * @file apps/floripa-dignidade/src/app/[locale]/denuncia/page.tsx
 * @section Citizen Reporting Domain - Localized Safe Reporting Page (Orchestrator)
 * @description Página localizada del Canal de Denuncia Cívica y Protección Territorial
 * (`/pt-BR/denuncia`, `/es-ES/denuncia`, `/en-US/denuncia`). Valida `[locale]` contra
 * `@floripa-dignidade/contracts`, carga diccionario bajo cascada resiliente ADR 0030,
 * mide latencia mediante `TraceExecutionTime` y emite telemetría SRE sin PII.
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
import { Newspaper, Scale, ShieldAlert, ShieldCheck } from 'lucide-react';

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

import { DenunciaChannelsGrid } from './components/DenunciaChannelsGrid';
import { DenunciaPrivacyShieldCard } from './components/DenunciaPrivacyShieldCard';
import { BuildDenunciaPageMetadata } from './logic/BuildDenunciaPageMetadata';
import { LoadDenunciaPageDictionary } from './logic/LoadDenunciaPageDictionary';

const PAGE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'CITIZEN_REPORTING_PAGE_ORCHESTRATOR',
);
const RENDER_PAGE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'RENDER_CITIZEN_REPORTING_PAGE',
);
const PAGE_RENDERED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CITIZEN_REPORTING_PAGE_RENDERED',
);

interface IDenunciaPageProperties {
  readonly params: Promise<{ readonly locale: string }>;
}

/**
 * Genera dinámicamente los metadatos SEO y `hreflang` para `/[locale]/denuncia`.
 */
export async function generateMetadata(
  propertiesSnapshot: IDenunciaPageProperties,
): Promise<Metadata> {
  const { locale: rawLocaleIdentifierLiteral } = await propertiesSnapshot.params;
  return await BuildDenunciaPageMetadata(rawLocaleIdentifierLiteral);
}

/**
 * Renderiza la página localizada de protección y orientación para denuncias cívicas.
 */
export default async function DenunciaPage(
  propertiesSnapshot: IDenunciaPageProperties,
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
      const dictionarySnapshot = await LoadDenunciaPageDictionary(validatedLocaleIdentifier);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: PAGE_MODULE_IDENTIFIER,
        operationCodeLiteral: PAGE_RENDERED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Página de denuncia cívica renderizada en [${validatedLocaleIdentifier}].`,
        semanticIntentTag: 'UI_CITIZEN_REPORTING_VISIT',
        contextMetadataSnapshot: Object.freeze({
          localeCodeLiteral: validatedLocaleIdentifier,
        }),
      });

      return (
        <main className="flex-grow flex flex-col items-center justify-start relative px-4 py-16 lg:py-24 overflow-x-hidden">
          <section className="max-w-4xl w-full text-center mb-16">
            <div className="inline-flex items-center gap-2 px-5 py-2 mb-6 rounded-full bg-red-50 border border-red-200 text-red-900 text-xs font-black uppercase tracking-[0.18em]">
              <ShieldAlert size={16} aria-hidden="true" />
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

          <DenunciaPrivacyShieldCard privacyShieldDictionary={dictionarySnapshot.privacyShield} />

          <DenunciaChannelsGrid
            intakeChannelsDictionary={dictionarySnapshot.intakeChannels}
            activeLocaleLiteral={validatedLocaleIdentifier}
          />

          <aside className="max-w-6xl w-full mb-14 p-8 lg:p-12 rounded-[2.5rem] bg-navy-950 text-white border border-navy-800 shadow-2xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-3xl">
                <h2 className="text-2xl font-black font-display text-white tracking-tight mb-3">
                  {dictionarySnapshot.roadmapNotice.titleLiteral}
                </h2>
                <p className="text-sm lg:text-base text-slate-100 leading-relaxed font-medium mb-0">
                  {dictionarySnapshot.roadmapNotice.descriptionLiteral}
                </p>
              </div>
              <div className="inline-flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-navy-900 border border-white/20 text-amber-300 text-xs font-extrabold tracking-wide flex-shrink-0">
                <Scale size={18} className="text-amber-300 flex-shrink-0" aria-hidden="true" />
                <span>{dictionarySnapshot.roadmapNotice.legalBasisLiteral}</span>
              </div>
            </div>
          </aside>

          <section className="max-w-3xl w-full flex flex-col sm:flex-row gap-5 justify-center items-center">
            <GlobalActionButton
              visualIntentConfigurationLiteral="CONVERSION"
              isPolymorphicBoolean={true}
              actionIdentifierLiteral="DENUNCIA_OPEN_TRANSPARENCY"
              forensicTestIdentifier="DENUNCIA_OPEN_TRANSPARENCY_CTA"
              externalClassName="w-full sm:w-auto text-base px-8 py-4"
            >
              <Link href={{ pathname: `/${validatedLocaleIdentifier}/transparencia` }}>
                <Newspaper className="w-5 h-5" aria-hidden="true" />
                <span>{dictionarySnapshot.actions.primaryCtaLabelLiteral}</span>
              </Link>
            </GlobalActionButton>

            <GlobalActionButton
              visualIntentConfigurationLiteral="OUTLINE"
              isPolymorphicBoolean={true}
              actionIdentifierLiteral="DENUNCIA_OPEN_OBSERVATORY"
              forensicTestIdentifier="DENUNCIA_OPEN_OBSERVATORY_CTA"
              externalClassName="w-full sm:w-auto text-base px-8 py-4 bg-white"
            >
              <Link
                href={{ pathname: `/${validatedLocaleIdentifier}/observatorio/gastos-publicos` }}
              >
                <ShieldCheck className="w-5 h-5 text-navy-900" aria-hidden="true" />
                <span>{dictionarySnapshot.actions.secondaryCtaLabelLiteral}</span>
              </Link>
            </GlobalActionButton>
          </section>
        </main>
      );
    },
  );
}
