'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/atoms/LanguageSwitcher.tsx
 * @section UI Foundry - Dynamic BCP 47 Language Switcher (Atom)
 * @description Selector de idioma dinámico generado desde `ACTIVE_LOCALES_ENTRIES_COLLECTION`
 * (`@floripa-dignidade/contracts`). Preserva la ruta actual reemplazando únicamente el primer
 * segmento BCP 47 (`/${locale}/...`), garantizando navegación accesible WCAG 2.2 AAA (`>= 44 px`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react';

import {
  ACTIVE_LOCALES_ENTRIES_COLLECTION,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';

export interface ILanguageSwitcherProperties {
  readonly activeLocaleIdentifier: TSupportedLocale;
  readonly onLocaleChangedAction?: () => void;
  readonly externalClassName?: string;
}

const buildTargetLocalizedPathLiteral = (
  currentPathnameLiteral: string,
  targetLocaleIdentifier: TSupportedLocale,
): string => {
  const pathSegmentsCollection = currentPathnameLiteral.split('/').filter(Boolean);
  if (pathSegmentsCollection.length === 0) {
    return `/${targetLocaleIdentifier}`;
  }

  const isFirstSegmentLocaleBoolean = ACTIVE_LOCALES_ENTRIES_COLLECTION.some(
    (localeEntry) => localeEntry.localeCodeLiteral === pathSegmentsCollection[0],
  );

  const remainingPathSegmentsCollection = isFirstSegmentLocaleBoolean
    ? pathSegmentsCollection.slice(1)
    : pathSegmentsCollection;

  return remainingPathSegmentsCollection.length > 0
    ? `/${targetLocaleIdentifier}/${remainingPathSegmentsCollection.join('/')}`
    : `/${targetLocaleIdentifier}`;
};

/**
 * Selector accesible de idiomas activos derivado dinámicamente del catálogo SSOT BCP 47.
 */
export const LanguageSwitcher: React.FC<ILanguageSwitcherProperties> = ({
  activeLocaleIdentifier,
  onLocaleChangedAction,
  externalClassName,
}) => {
  const currentPathnameLiteral = usePathname() || `/${activeLocaleIdentifier}`;

  return (
    <nav
      aria-label="Language selector"
      className={GlobalStyleClassMerger('inline-flex items-center gap-1', externalClassName)}
    >
      {ACTIVE_LOCALES_ENTRIES_COLLECTION.map((localeEntry) => {
        const isCurrentLocaleBoolean = localeEntry.localeCodeLiteral === activeLocaleIdentifier;
        const shortLanguageBadgeLiteral =
          localeEntry.localeCodeLiteral.split('-')[0]?.toUpperCase() ??
          localeEntry.localeCodeLiteral;
        const targetPathnameLiteral = buildTargetLocalizedPathLiteral(
          currentPathnameLiteral,
          localeEntry.localeCodeLiteral,
        );

        return (
          <Link
            key={localeEntry.localeCodeLiteral}
            href={{ pathname: targetPathnameLiteral }}
            onClick={onLocaleChangedAction}
            hrefLang={localeEntry.localeCodeLiteral}
            lang={localeEntry.localeCodeLiteral}
            aria-label={localeEntry.nativeLabelLiteral}
            aria-current={isCurrentLocaleBoolean ? 'true' : undefined}
            className={GlobalStyleClassMerger(
              'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
              isCurrentLocaleBoolean
                ? 'bg-navy-900 text-white'
                : 'border border-slate-300 bg-white text-navy-900 hover:border-navy-900 hover:bg-slate-50',
            )}
          >
            {shortLanguageBadgeLiteral}
          </Link>
        );
      })}
    </nav>
  );
};
