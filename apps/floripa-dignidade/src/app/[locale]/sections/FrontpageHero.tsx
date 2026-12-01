'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/sections/FrontpageHero.tsx
 * @section Frontpage Section - Hero Banner
 * @description Sección principal de portada con titular `Lexend`, CTAs enlazados con
 * `<Link>` hacia `/[locale]/denuncia` y `/[locale]/transparencia`, telemetría SRE
 * sin casteos y accesibilidad WCAG 2.2 AAA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Link from 'next/link';
import React, { useCallback } from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

export interface IFrontpageHeroProperties {
  readonly activeLocaleIdentifier: TSupportedLocale;
  readonly badgeLabelLiteral: string;
  readonly headlineMainLiteral: string;
  readonly headlineAccentLiteral: string;
  readonly descriptionLiteral: string;
  readonly primaryActionLabelLiteral: string;
  readonly secondaryActionLabelLiteral: string;
}

const SECTION_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('FRONTPAGE_HERO_SECTION');
const PRIMARY_CTA_OPERATION_CODE = OperationCodeSchema.parse('HERO_PRIMARY_CTA_CLICKED');
const SECONDARY_CTA_OPERATION_CODE = OperationCodeSchema.parse('HERO_SECONDARY_CTA_CLICKED');

/**
 * Renderiza el Hero principal de la portada con CTAs navegables y telemetría ciudadana.
 */
export const FrontpageHero: React.FC<IFrontpageHeroProperties> = ({
  activeLocaleIdentifier,
  badgeLabelLiteral,
  headlineMainLiteral,
  headlineAccentLiteral,
  descriptionLiteral,
  primaryActionLabelLiteral,
  secondaryActionLabelLiteral,
}) => {
  const emitCtaClickTelemetryAction = useCallback(
    (ctaKindLiteral: 'PRIMARY' | 'SECONDARY') => {
      const isPrimaryBoolean = ctaKindLiteral === 'PRIMARY';
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: SECTION_MODULE_IDENTIFIER,
        operationCodeLiteral: isPrimaryBoolean
          ? PRIMARY_CTA_OPERATION_CODE
          : SECONDARY_CTA_OPERATION_CODE,
        correlationIdentifier: ResolveCorrelationIdentifier(),
        messageContentLiteral: isPrimaryBoolean
          ? `Ciudadano activó acción primaria en Hero: [${primaryActionLabelLiteral}].`
          : `Ciudadano activó acceso a transparencia en Hero: [${secondaryActionLabelLiteral}].`,
        semanticIntentTag: 'UI_CONVERSION_INTENT',
        contextMetadataSnapshot: Object.freeze({
          activeLocaleIdentifier,
          targetRoutePathLiteral: isPrimaryBoolean
            ? `/${activeLocaleIdentifier}/denuncia`
            : `/${activeLocaleIdentifier}/transparencia`,
        }),
      });
    },
    [activeLocaleIdentifier, primaryActionLabelLiteral, secondaryActionLabelLiteral],
  );

  return (
    <section
      aria-labelledby="frontpage-hero-heading"
      className="relative overflow-hidden bg-gradient-to-b from-navy-900 via-navy-900 to-navy-950 py-20 text-white lg:py-28"
    >
      <div className="container-standard relative z-10 max-w-4xl text-center">
        <div className="mb-6 inline-flex items-center rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-400 backdrop-blur-sm">
          {badgeLabelLiteral}
        </div>

        <h1
          id="frontpage-hero-heading"
          className="text-balance font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
        >
          {headlineMainLiteral}{' '}
          <span className="text-amber-500 underline decoration-amber-500/40 underline-offset-8">
            {headlineAccentLiteral}
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-200 sm:text-xl">
          {descriptionLiteral}
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <GlobalActionButton
            visualIntentConfigurationLiteral="CONVERSION"
            actionIdentifierLiteral="HERO_PRIMARY_CTA"
            isPolymorphicBoolean={true}
            onClick={() => emitCtaClickTelemetryAction('PRIMARY')}
            externalClassName="w-full sm:w-auto font-bold shadow-lg"
          >
            <Link href={{ pathname: `/${activeLocaleIdentifier}/denuncia` }}>
              {primaryActionLabelLiteral}
            </Link>
          </GlobalActionButton>

          <GlobalActionButton
            visualIntentConfigurationLiteral="OUTLINE"
            actionIdentifierLiteral="HERO_SECONDARY_CTA"
            isPolymorphicBoolean={true}
            onClick={() => emitCtaClickTelemetryAction('SECONDARY')}
            externalClassName="w-full sm:w-auto border-white text-white hover:bg-white/10"
          >
            <Link href={{ pathname: `/${activeLocaleIdentifier}/transparencia` }}>
              {secondaryActionLabelLiteral}
            </Link>
          </GlobalActionButton>
        </div>
      </div>
    </section>
  );
};
