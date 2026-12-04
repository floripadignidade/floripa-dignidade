'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/atoms/SearchFeedbackPanel.tsx
 * @section UI Foundry - Search Feedback & Results Panel (Atom)
 * @description Panel desplegable accesible (`role="listbox"`, `aria-live="polite"`)
 * que agrupa los resultados por categoría de entidad, resalta coincidencias con
 * contraste WCAG 2.2 AAA y sincroniza la selección activa de teclado (`ArrowUp`/`ArrowDown`/`Enter`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Link from 'next/link';
import React from 'react';

import {
  groupSearchResultsByCategoryAction,
  type ISearchFeedbackResultItem,
  resolveEmptySearchLabelLiteral,
} from '../logic/SearchWidgetPresentationHelpers';
import { SearchResultHighlightText } from './SearchResultHighlightText';

export type { ISearchFeedbackResultItem };

export interface ISearchFeedbackPanelProperties {
  readonly listboxElementIdentifier: string;
  readonly isVisibleBoolean: boolean;
  readonly isLoadingBoolean: boolean;
  readonly queryLiteral: string;
  readonly searchingFeedbackLabelLiteral: string;
  readonly activeLocaleIdentifier?: string;
  readonly activeResultIndexNumeric: number;
  readonly resultsCollection: readonly ISearchFeedbackResultItem[];
  readonly onResultSelectedAction?: () => void;
}

/**
 * Panel flotante accesible de resultados clasificados por entidad y navegación por teclado.
 */
export const SearchFeedbackPanel: React.FC<ISearchFeedbackPanelProperties> = ({
  listboxElementIdentifier,
  isVisibleBoolean,
  isLoadingBoolean,
  queryLiteral,
  searchingFeedbackLabelLiteral,
  activeLocaleIdentifier = 'pt-BR',
  activeResultIndexNumeric,
  resultsCollection,
  onResultSelectedAction,
}) => {
  if (!isVisibleBoolean || queryLiteral.trim().length < 2) {
    return null;
  }

  const groupedSectionsCollection = groupSearchResultsByCategoryAction(
    resultsCollection,
    activeLocaleIdentifier,
  );

  return (
    <div
      id={listboxElementIdentifier}
      role="listbox"
      aria-live="polite"
      className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-xl"
    >
      {isLoadingBoolean ? (
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-navy-900">
          {searchingFeedbackLabelLiteral}
        </div>
      ) : groupedSectionsCollection.length === 0 ? (
        <p className="px-3 py-2 text-xs text-slate-600">
          {resolveEmptySearchLabelLiteral(activeLocaleIdentifier)}
        </p>
      ) : (
        <div className="space-y-2">
          {groupedSectionsCollection.map((sectionSnapshot) => (
            <div
              key={sectionSnapshot.entityCategoryLiteral}
              role="group"
              aria-label={sectionSnapshot.headingLabelLiteral}
            >
              <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                {sectionSnapshot.headingLabelLiteral}
              </p>
              <ul className="space-y-1">
                {sectionSnapshot.itemsCollection.map(({ itemSnapshot, flatIndexNumeric }) => {
                  const isOptionSelectedBoolean = flatIndexNumeric === activeResultIndexNumeric;
                  const optionElementIdentifier = `${listboxElementIdentifier}-option-${flatIndexNumeric}`;

                  return (
                    <li
                      key={itemSnapshot.entryIdentifier}
                      id={optionElementIdentifier}
                      role="option"
                      aria-selected={isOptionSelectedBoolean}
                    >
                      <Link
                        href={{ pathname: itemSnapshot.targetRoutePathLiteral }}
                        data-search-option-index={flatIndexNumeric}
                        onClick={onResultSelectedAction}
                        className={`flex min-h-[44px] flex-col justify-center rounded-md px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isOptionSelectedBoolean
                            ? 'bg-amber-50 ring-2 ring-amber-500'
                            : 'hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-xs font-bold text-navy-900">
                          <SearchResultHighlightText
                            textLiteral={itemSnapshot.titleLiteral}
                            queryLiteral={queryLiteral}
                          />
                        </span>
                        <span className="line-clamp-1 text-xs text-slate-600">
                          <SearchResultHighlightText
                            textLiteral={itemSnapshot.summarySnippetLiteral}
                            queryLiteral={queryLiteral}
                          />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
