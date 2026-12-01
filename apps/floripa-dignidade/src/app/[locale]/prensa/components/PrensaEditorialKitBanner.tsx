/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/components/PrensaEditorialKitBanner.tsx
 * @section Press & Voice UI - Editorial Verification Banner (Atom)
 * @description Bloque institucional de sala de prensa con estándares de verificación
 * documental, base normativa LAI/MROSC/LGPD y contraste WCAG 2.2 Nivel AAA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type React from 'react';
import { useId } from 'react';
import { Scale, ShieldCheck } from 'lucide-react';

import type { IPrensaPageI18n } from '../i18n/schemas/PrensaPage.i18n.schema';

interface IPrensaEditorialKitBannerProperties {
  readonly pressKitDictionary: IPrensaPageI18n['pressKit'];
}

/**
 * Renderiza el bloque informativo de verificación documental para prensa e investigadores.
 */
export const PrensaEditorialKitBanner: React.FC<IPrensaEditorialKitBannerProperties> = ({
  pressKitDictionary,
}) => {
  const componentInstanceIdentifier = useId();
  const headingElementIdentifier = `prensa-kit-heading-${componentInstanceIdentifier}`;

  return (
    <section
      aria-labelledby={headingElementIdentifier}
      className="max-w-6xl w-full mb-14 p-8 lg:p-12 rounded-[2.5rem] bg-navy-950 text-white border border-navy-800 shadow-2xl"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="flex items-start gap-5 max-w-3xl">
          <div
            className="w-12 h-12 rounded-2xl bg-navy-900 border border-white/20 text-amber-300 flex items-center justify-center flex-shrink-0"
            aria-hidden="true"
          >
            <ShieldCheck size={24} />
          </div>

          <div className="flex flex-col gap-3">
            <h2
              id={headingElementIdentifier}
              className="text-2xl lg:text-3xl font-black font-display tracking-tight text-white m-0"
            >
              {pressKitDictionary.headlineLiteral}
            </h2>
            <p className="text-sm lg:text-base text-slate-100 leading-relaxed font-medium m-0">
              {pressKitDictionary.descriptionLiteral}
            </p>
            <p className="text-xs lg:text-sm text-amber-200 font-semibold m-0">
              {pressKitDictionary.contactNoticeLiteral}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-navy-900 border border-white/20 text-amber-300 text-xs font-extrabold tracking-wide flex-shrink-0 lg:max-w-md">
          <Scale size={18} className="text-amber-300 flex-shrink-0" aria-hidden="true" />
          <span>{pressKitDictionary.verificationStandardLiteral}</span>
        </div>
      </div>
    </section>
  );
};
