/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/components/PrensaBriefingsGrid.tsx
 * @section Press & Voice UI - Briefings Grid (Atom)
 * @description Renderiza los comunicados y apuraciones verificadas de la sala de prensa
 * con fecha ISO, fuente documental y enlace localizado compatible con `typedRoutes: true`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type React from 'react';
import { useId } from 'react';
import Link from 'next/link';
import { ArrowUpRight, FileCheck } from 'lucide-react';

import type { IPrensaPageI18n } from '../i18n/schemas/PrensaPage.i18n.schema';

interface IPrensaBriefingsGridProperties {
  readonly featuredBriefingsDictionary: IPrensaPageI18n['featuredBriefings'];
  readonly activeLocaleLiteral: string;
}

const resolveLocalizedPathnameLiteral = (
  rawPathLiteral: string,
  activeLocaleLiteral: string,
): string => {
  const trimmedPathLiteral = rawPathLiteral.trim();
  if (trimmedPathLiteral === '' || trimmedPathLiteral === '/') {
    return `/${activeLocaleLiteral}`;
  }
  if (trimmedPathLiteral.startsWith(`/${activeLocaleLiteral}`)) {
    return trimmedPathLiteral;
  }
  return `/${activeLocaleLiteral}${trimmedPathLiteral.startsWith('/') ? trimmedPathLiteral : `/${trimmedPathLiteral}`}`;
};

/**
 * Renderiza la grilla de comunicados verificados de prensa y voz ciudadana.
 */
export const PrensaBriefingsGrid: React.FC<IPrensaBriefingsGridProperties> = ({
  featuredBriefingsDictionary,
  activeLocaleLiteral,
}) => {
  const componentInstanceIdentifier = useId();
  const headingElementIdentifier = `prensa-briefings-heading-${componentInstanceIdentifier}`;

  return (
    <section aria-labelledby={headingElementIdentifier} className="max-w-6xl w-full mb-16">
      <header className="max-w-3xl mb-10">
        <h2
          id={headingElementIdentifier}
          className="text-3xl lg:text-4xl font-black font-display text-navy-950 tracking-tight mb-3"
        >
          {featuredBriefingsDictionary.sectionHeadingLiteral}
        </h2>
        <p className="text-base lg:text-lg text-slate-700 leading-relaxed font-medium mb-0">
          {featuredBriefingsDictionary.sectionSubtitleLiteral}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {featuredBriefingsDictionary.briefingsCollection.map((briefingSnapshot) => {
          const localizedHrefLiteral = resolveLocalizedPathnameLiteral(
            briefingSnapshot.targetPathLiteral,
            activeLocaleLiteral,
          );

          return (
            <article
              key={briefingSnapshot.briefingIdentifier}
              className="p-8 rounded-[2rem] bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full bg-navy-50 text-navy-900 border border-navy-100 text-xs font-black uppercase tracking-wider">
                    {briefingSnapshot.categoryBadgeLiteral}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {briefingSnapshot.publishedDateIsoLiteral}
                  </span>
                </div>

                <h3 className="text-xl font-black text-navy-950 tracking-tight leading-snug mb-3">
                  {briefingSnapshot.headlineLiteral}
                </h3>

                <p className="text-sm text-slate-700 leading-relaxed font-medium mb-0">
                  {briefingSnapshot.summaryLiteral}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 font-mono flex items-center gap-1.5 truncate">
                  <FileCheck size={14} className="flex-shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {featuredBriefingsDictionary.sourcePrefixLiteral}{' '}
                    {briefingSnapshot.sourceReferenceLiteral}
                  </span>
                </span>

                <Link
                  href={{ pathname: localizedHrefLiteral }}
                  aria-label={`${featuredBriefingsDictionary.accessLabelLiteral}: ${briefingSnapshot.headlineLiteral}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-amber-500 text-navy-950 font-black text-xs uppercase tracking-wider transition-colors flex-shrink-0 touch-target-min"
                >
                  <span>{featuredBriefingsDictionary.accessLabelLiteral}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
