'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/atoms/SearchFeedbackPanel.tsx
 * @section UI Foundry - Search Feedback & Results Panel (Atom)
 * @description Panel desplegable accesible (`role="region"`, `aria-live="polite"`)
 * que muestra el estado de consulta en vivo contra `/api/search` y renderiza enlaces
 * navegables hacia resultados del portal con área táctil mínima WCAG 2.2 (`>= 44 px`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Link from 'next/link';
import React from 'react';

export interface ISearchFeedbackResultItem {
  readonly entryIdentifier: string;
  readonly entityCategoryLiteral: string;
  readonly titleLiteral: string;
  readonly summarySnippetLiteral: string;
  readonly targetRoutePathLiteral: string;
}

export interface ISearchFeedbackPanelProperties {
  readonly isVisibleBoolean: boolean;
  readonly isLoadingBoolean: boolean;
  readonly queryLiteral: string;
  readonly searchingFeedbackLabelLiteral: string;
  readonly activeLocaleIdentifier?: string;
  readonly resultsCollection: readonly ISearchFeedbackResultItem[];
  readonly onResultSelectedAction?: () => void;
}

const DEFAULT_EMPTY_SEARCH_MESSAGE_LITERAL = 'Nenhum resultado encontrado para esta busca.';

const EMPTY_SEARCH_MESSAGES_BY_BASE_LANGUAGE: ReadonlyMap<string, string> = new Map<string, string>(
  [
    ['pt', DEFAULT_EMPTY_SEARCH_MESSAGE_LITERAL],
    ['es', 'No se encontraron resultados para esta búsqueda.'],
    ['en', 'No matching results found for this search.'],
  ],
);

const resolveEmptySearchLabelLiteral = (activeLocaleIdentifier: string): string => {
  const baseLanguageLiteral = activeLocaleIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  return (
    EMPTY_SEARCH_MESSAGES_BY_BASE_LANGUAGE.get(baseLanguageLiteral) ??
    DEFAULT_EMPTY_SEARCH_MESSAGE_LITERAL
  );
};

interface ISearchResultsListProperties {
  readonly resultsCollection: readonly ISearchFeedbackResultItem[];
  readonly onResultSelectedAction?: () => void;
}

const SearchResultsList: React.FC<ISearchResultsListProperties> = ({
  resultsCollection,
  onResultSelectedAction,
}) => (
  <ul className="space-y-1">
    {resultsCollection.map((resultItem) => (
      <li key={resultItem.entryIdentifier}>
        <Link
          href={{ pathname: resultItem.targetRoutePathLiteral }}
          onClick={onResultSelectedAction}
          className="flex min-h-[44px] flex-col justify-center rounded-md px-3 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <span className="text-xs font-bold text-navy-900">{resultItem.titleLiteral}</span>
          <span className="line-clamp-1 text-xs text-slate-600">
            {resultItem.summarySnippetLiteral}
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

/**
 * Panel flotante accesible de retroalimentación y resultados de búsqueda instantánea.
 */
export const SearchFeedbackPanel: React.FC<ISearchFeedbackPanelProperties> = ({
  isVisibleBoolean,
  isLoadingBoolean,
  queryLiteral,
  searchingFeedbackLabelLiteral,
  activeLocaleIdentifier = 'pt-BR',
  resultsCollection,
  onResultSelectedAction,
}) => {
  if (!isVisibleBoolean || queryLiteral.trim().length < 2) {
    return null;
  }

  return (
    <div
      role="region"
      aria-live="polite"
      className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-xl"
    >
      {isLoadingBoolean ? (
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-navy-900">
          {searchingFeedbackLabelLiteral}
        </div>
      ) : resultsCollection.length === 0 ? (
        <p className="px-3 py-2 text-xs text-slate-600">
          {resolveEmptySearchLabelLiteral(activeLocaleIdentifier)}
        </p>
      ) : (
        <SearchResultsList
          resultsCollection={resultsCollection}
          {...(onResultSelectedAction !== undefined && { onResultSelectedAction })}
        />
      )}
    </div>
  );
};
