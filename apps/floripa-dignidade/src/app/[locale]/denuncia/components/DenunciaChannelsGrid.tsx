/**
 * @file apps/floripa-dignidade/src/app/[locale]/denuncia/components/DenunciaChannelsGrid.tsx
 * @section Citizen Reporting UI - Safe Channels Grid (Atom)
 * @description Renderiza las tarjetas localizadas de preservación segura de evidencias,
 * cruce de contratos fiscales y seguimiento territorial con enlaces internos tipados.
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
import { ArrowUpRight } from 'lucide-react';

import type { IDenunciaPageI18n } from '../i18n/schemas/DenunciaPage.i18n.schema';

interface IDenunciaChannelsGridProperties {
  readonly intakeChannelsDictionary: IDenunciaPageI18n['intakeChannels'];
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
 * Renderiza la grilla accesible de protocolos y enlaces cívicos verificados.
 */
export const DenunciaChannelsGrid: React.FC<IDenunciaChannelsGridProperties> = ({
  intakeChannelsDictionary,
  activeLocaleLiteral,
}) => {
  const componentInstanceIdentifier = useId();
  const headingElementIdentifier = `denuncia-channels-heading-${componentInstanceIdentifier}`;

  return (
    <section aria-labelledby={headingElementIdentifier} className="max-w-6xl w-full mb-16">
      <header className="max-w-3xl mb-10">
        <h2
          id={headingElementIdentifier}
          className="text-3xl lg:text-4xl font-black font-display text-navy-950 tracking-tight mb-3"
        >
          {intakeChannelsDictionary.sectionHeadingLiteral}
        </h2>
        <p className="text-base lg:text-lg text-slate-700 leading-relaxed font-medium mb-0">
          {intakeChannelsDictionary.sectionSubtitleLiteral}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {intakeChannelsDictionary.channelsCollection.map((channelSnapshot) => {
          const localizedHrefLiteral = resolveLocalizedPathnameLiteral(
            channelSnapshot.targetPathLiteral,
            activeLocaleLiteral,
          );

          return (
            <article
              key={channelSnapshot.channelIdentifier}
              className="p-8 rounded-[2rem] bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between gap-6"
            >
              <div>
                <span className="inline-block px-3 py-1 mb-4 rounded-full bg-navy-50 text-navy-900 border border-navy-100 text-xs font-black uppercase tracking-wider">
                  {channelSnapshot.statusBadgeLiteral}
                </span>
                <h3 className="text-xl font-black text-navy-950 tracking-tight mb-3">
                  {channelSnapshot.titleLiteral}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed font-medium mb-0">
                  {channelSnapshot.descriptionLiteral}
                </p>
              </div>

              <Link
                href={{ pathname: localizedHrefLiteral }}
                className="inline-flex min-h-[44px] items-center justify-between gap-2 px-5 py-3 rounded-full bg-slate-100 hover:bg-amber-500 text-navy-950 font-black text-xs uppercase tracking-wider transition-colors touch-target-min"
              >
                <span>{channelSnapshot.actionLabelLiteral}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
};
