/**
 * @file apps/floripa-dignidade/src/app/[locale]/components/GlobalPortalFooter.tsx
 * @section Application Shell - Global Institutional Footer
 * @description Pie de página institucional global (WCAG 2.2 AAA, contraste `>= 12:1`)
 * con mapa de navegación completo en portugués, español e inglés, sello legal
 * LAI / MROSC / LGPD y enlaces localizados compatibles con `typedRoutes: true`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029 / ADR 0030).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Link from 'next/link';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { GlobalBrandLogo } from '@floripa-dignidade/shared-ui-foundry';

interface IFooterCopySnapshot {
  readonly missionSummaryLiteral: string;
  readonly navigationHeadingLiteral: string;
  readonly legalHeadingLiteral: string;
  readonly legalBasisLiteral: string;
  readonly privacyNoteLiteral: string;
  readonly logoNavigationAriaLabelLiteral: string;
  readonly links: {
    readonly identity: string;
    readonly transparency: string;
    readonly observatory: string;
    readonly press: string;
    readonly report: string;
  };
  readonly copyrightLiteral: string;
}

const DEFAULT_PORTUGUESE_FOOTER_COPY: IFooterCopySnapshot = {
  missionSummaryLiteral:
    'Plataforma cívica independente para defesa dos direitos humanos, fiscalização do orçamento público e transparência ativa em Florianópolis.',
  navigationHeadingLiteral: 'Navegação Institucional',
  legalHeadingLiteral: 'Conformidade e Direitos',
  legalBasisLiteral: 'Lei 12.527/2011 (LAI) • Lei 13.019/2014 (MROSC) • Lei 13.709/2018 (LGPD)',
  privacyNoteLiteral:
    'Zero rastreamento publicitário. Identidades civis protegidas por ofuscação criptográfica.',
  logoNavigationAriaLabelLiteral: 'Floripa Dignidade — Voltar para o início',
  links: {
    identity: 'Identidade Institucional',
    transparency: 'Transparência Ativa',
    observatory: 'Observatório de Gastos',
    press: 'Imprensa & Voz Dignidade',
    report: 'Canal de Denúncia',
  },
  copyrightLiteral: 'Floripa Dignidade — Defesa Cívica e Cidadania.',
};

const FOOTER_COPY_BY_BASE_LANGUAGE: ReadonlyMap<string, IFooterCopySnapshot> = new Map<
  string,
  IFooterCopySnapshot
>([
  ['pt', DEFAULT_PORTUGUESE_FOOTER_COPY],
  [
    'es',
    {
      missionSummaryLiteral:
        'Plataforma cívica independiente para la defensa de los derechos humanos, fiscalización del gasto público y transparencia activa en Florianópolis.',
      navigationHeadingLiteral: 'Navegación Institucional',
      legalHeadingLiteral: 'Cumplimiento y Derechos',
      legalBasisLiteral: 'Ley 12.527/2011 (LAI) • Ley 13.019/2014 (MROSC) • Ley 13.709/2018 (LGPD)',
      privacyNoteLiteral:
        'Cero rastreo publicitario. Identidades civiles protegidas mediante ofuscación criptográfica.',
      logoNavigationAriaLabelLiteral: 'Floripa Dignidade — Volver al inicio',
      links: {
        identity: 'Identidad Institucional',
        transparency: 'Transparencia Activa',
        observatory: 'Observatorio de Gastos',
        press: 'Prensa y Voz Dignidad',
        report: 'Canal de Denuncia',
      },
      copyrightLiteral: 'Floripa Dignidade — Defensa Cívica y Ciudadanía.',
    },
  ],
  [
    'en',
    {
      missionSummaryLiteral:
        'Independent civic platform for human rights defense, public budget oversight, and proactive transparency in Florianópolis.',
      navigationHeadingLiteral: 'Institutional Navigation',
      legalHeadingLiteral: 'Compliance and Rights',
      legalBasisLiteral:
        'Law 12.527/2011 (FOIA) • Law 13.019/2014 (MROSC) • Law 13.709/2018 (LGPD)',
      privacyNoteLiteral:
        'Zero advertising tracking. Citizen identities protected via cryptographic masking.',
      logoNavigationAriaLabelLiteral: 'Floripa Dignidade — Back to home',
      links: {
        identity: 'Institutional Identity',
        transparency: 'Proactive Transparency',
        observatory: 'Expenditure Observatory',
        press: 'Press & Dignity Voice',
        report: 'Reporting Channel',
      },
      copyrightLiteral: 'Floripa Dignidade — Civic Defense and Citizenship.',
    },
  ],
]);

/**
 * Pie de página global localizado para todas las vistas bajo `/[locale]/`.
 */
export const GlobalPortalFooter = ({
  activeLocaleIdentifier,
}: {
  readonly activeLocaleIdentifier: TSupportedLocale;
}) => {
  const baseLanguageLiteral = activeLocaleIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  const copySnapshot =
    FOOTER_COPY_BY_BASE_LANGUAGE.get(baseLanguageLiteral) ?? DEFAULT_PORTUGUESE_FOOTER_COPY;

  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-white">
      <div className="container-standard py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <GlobalBrandLogo
              imageWidthPixelQuantity={180}
              imageHeightPixelQuantity={60}
              isNavigationLinkEnabledBoolean={true}
              isPolymorphicBoolean={false}
              visualVariantLiteral="MONOCHROME_WHITE"
              labels={{
                logoAlternativeTextLiteral: 'Floripa Dignidade',
                navigationAriaLabelLiteral: copySnapshot.logoNavigationAriaLabelLiteral,
              }}
            />
            <p className="max-w-sm text-sm leading-relaxed text-slate-300">
              {copySnapshot.missionSummaryLiteral}
            </p>
          </div>

          <nav aria-label={copySnapshot.navigationHeadingLiteral} className="space-y-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-amber-400">
              {copySnapshot.navigationHeadingLiteral}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href={{ pathname: `/${activeLocaleIdentifier}/identidad` }}
                  className="inline-flex min-h-[44px] items-center text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {copySnapshot.links.identity}
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: `/${activeLocaleIdentifier}/transparencia` }}
                  className="inline-flex min-h-[44px] items-center text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {copySnapshot.links.transparency}
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: `/${activeLocaleIdentifier}/observatorio/gastos-publicos` }}
                  className="inline-flex min-h-[44px] items-center text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {copySnapshot.links.observatory}
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: `/${activeLocaleIdentifier}/prensa` }}
                  className="inline-flex min-h-[44px] items-center text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {copySnapshot.links.press}
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: `/${activeLocaleIdentifier}/denuncia` }}
                  className="inline-flex min-h-[44px] items-center font-semibold text-amber-400 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {copySnapshot.links.report}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="space-y-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-amber-400">
              {copySnapshot.legalHeadingLiteral}
            </h2>
            <p className="text-sm font-medium text-slate-200">{copySnapshot.legalBasisLiteral}</p>
            <p className="text-xs leading-relaxed text-slate-300">
              {copySnapshot.privacyNoteLiteral}
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-300">
          {copySnapshot.copyrightLiteral}
        </div>
      </div>
    </footer>
  );
};
