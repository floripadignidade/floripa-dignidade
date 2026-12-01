/**
 * @file apps/floripa-dignidade/src/app/[locale]/denuncia/components/DenunciaPrivacyShieldCard.tsx
 * @section Citizen Reporting UI - LGPD Privacy Shield Card (Atom)
 * @description Presenta las garantías técnicas de anonimato, cadena de custodia SHA-256
 * y cero rastreo comercial en el canal de denuncias con contraste WCAG 2.2 AAA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type React from 'react';
import { useId } from 'react';
import { EyeOff, FileCheck, Lock } from 'lucide-react';

import type { IDenunciaPageI18n } from '../i18n/schemas/DenunciaPage.i18n.schema';

interface IDenunciaPrivacyShieldCardProperties {
  readonly privacyShieldDictionary: IDenunciaPageI18n['privacyShield'];
}

const GUARANTEE_ICONS_MAPPING: Readonly<Record<string, React.ReactNode>> = Object.freeze({
  PII_MASKING: <EyeOff size={22} className="text-amber-500" aria-hidden="true" />,
  MERKLE_AUDIT: <FileCheck size={22} className="text-bridge-500" aria-hidden="true" />,
  ZERO_RETAIL_TRACKING: <Lock size={22} className="text-emerald-600" aria-hidden="true" />,
});

/**
 * Renderiza el bloque institucional de garantías de privacidad LGPD.
 */
export const DenunciaPrivacyShieldCard: React.FC<IDenunciaPrivacyShieldCardProperties> = ({
  privacyShieldDictionary,
}) => {
  const componentInstanceIdentifier = useId();
  const headingElementIdentifier = `denuncia-privacy-heading-${componentInstanceIdentifier}`;

  return (
    <section
      aria-labelledby={headingElementIdentifier}
      className="max-w-6xl w-full mb-16 p-8 lg:p-12 rounded-[2.5rem] bg-white border border-slate-200 shadow-xl"
    >
      <div className="max-w-3xl mb-10">
        <h2
          id={headingElementIdentifier}
          className="text-2xl lg:text-4xl font-black font-display text-navy-950 tracking-tight mb-3"
        >
          {privacyShieldDictionary.headlineLiteral}
        </h2>
        <p className="text-base lg:text-lg text-slate-700 leading-relaxed font-medium mb-0">
          {privacyShieldDictionary.descriptionLiteral}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {privacyShieldDictionary.guaranteesCollection.map((guaranteeSnapshot) => (
          <article
            key={guaranteeSnapshot.identifier}
            className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3"
          >
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-sm">
              {GUARANTEE_ICONS_MAPPING[guaranteeSnapshot.identifier] ?? (
                <Lock size={22} className="text-navy-900" aria-hidden="true" />
              )}
            </div>
            <h3 className="text-lg font-black text-navy-950 tracking-tight m-0">
              {guaranteeSnapshot.titleLiteral}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed font-medium m-0">
              {guaranteeSnapshot.descriptionLiteral}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
};
