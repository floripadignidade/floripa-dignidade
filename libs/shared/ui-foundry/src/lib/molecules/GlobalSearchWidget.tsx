'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/GlobalSearchWidget.tsx
 * @section UI Foundry - Global Search Widget (Molecule)
 * @description Campo de búsqueda ciudadana instantánea con atajo de teclado (`Ctrl/Cmd+K`),
 * consulta debounced (`250 ms`) hacia `GET /api/search`, cancelación `AbortController`
 * y telemetría SRE conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Search } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  GlobalSearchWidgetPropertiesSchema,
  type IGlobalSearchWidgetProperties,
  type IGlobalSearchWidgetPropertiesInput,
} from '@floripa-dignidade/shared-ui-contracts';
import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { type ISearchFeedbackResultItem, SearchFeedbackPanel } from './atoms/SearchFeedbackPanel';
import { useSearchHardwareSentry } from './hooks/useSearchHardwareSentry';

const WIDGET_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('GLOBAL_SEARCH_WIDGET_UI');
const SEARCH_FOCUS_OPERATION_CODE = OperationCodeSchema.parse('SEARCH_WIDGET_FOCUSED');
const SEARCH_QUERY_OPERATION_CODE = OperationCodeSchema.parse('SEARCH_QUERY_DISPATCHED');
const SEARCH_DEBOUNCE_IN_MILLISECONDS_QUANTITY = 250;

interface ISearchGatewayResponse {
  readonly isOperationSuccessfulBoolean?: boolean;
  readonly resultsCollection?: readonly ISearchFeedbackResultItem[];
}

const fetchPortalSearchResultsAction = async (
  trimmedQueryLiteral: string,
  activeLocaleIdentifier: string,
  abortSignal: AbortSignal,
): Promise<readonly ISearchFeedbackResultItem[]> => {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const endpointUrlLiteral =
    `/api/search?query=${encodeURIComponent(trimmedQueryLiteral)}` +
    `&locale=${encodeURIComponent(activeLocaleIdentifier)}&limit=6`;

  const response = await globalThis.fetch(endpointUrlLiteral, {
    method: 'GET',
    headers: {
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    signal: abortSignal,
  });

  if (!response.ok) {
    return [];
  }

  const payloadSnapshot = (await response.json()) as ISearchGatewayResponse;
  return payloadSnapshot.resultsCollection ?? [];
};

/**
 * Molécula interactiva de búsqueda ciudadana conectada en tiempo real a `/api/search`.
 */
export const GlobalSearchWidget: React.FC<IGlobalSearchWidgetPropertiesInput> = (
  unvalidatedProps,
) => {
  const validatedProperties: IGlobalSearchWidgetProperties = useMemo(
    () => GlobalSearchWidgetPropertiesSchema.parse(unvalidatedProps),
    [unvalidatedProps],
  );

  const [activeSearchQueryLiteral, setActiveSearchQueryLiteral] = useState<string>('');
  const [isSearchingBoolean, setIsSearchingBoolean] = useState<boolean>(false);
  const [isPanelDismissedBoolean, setIsPanelDismissedBoolean] = useState<boolean>(false);
  const [searchResultsCollection, setSearchResultsCollection] = useState<
    readonly ISearchFeedbackResultItem[]
  >([]);

  const {
    placeholderLabelLiteral,
    searchingFeedbackLabelLiteral,
    keyboardShortcutBadgeLiteral,
    searchAriaLabelLiteral,
    activeLocaleIdentifier = 'pt-BR',
    externalClassName,
    onSearchQueryChanged,
  } = validatedProperties;

  const {
    inputHardwareReference,
    isInputFocusedBoolean,
    handleFocusAction: activateHardwareFocusAction,
    handleBlurAction: deactivateHardwareFocusAction,
  } = useSearchHardwareSentry(true);

  useEffect(() => {
    const trimmedQueryLiteral = activeSearchQueryLiteral.trim();
    if (trimmedQueryLiteral.length < 2) {
      setSearchResultsCollection([]);
      setIsSearchingBoolean(false);
      return;
    }

    const abortController = new AbortController();
    setIsSearchingBoolean(true);

    const debounceTimerReference = setTimeout(() => {
      void fetchPortalSearchResultsAction(
        trimmedQueryLiteral,
        activeLocaleIdentifier,
        abortController.signal,
      )
        .then((resultsCollection) => {
          if (!abortController.signal.aborted) {
            setSearchResultsCollection(resultsCollection);
            setIsSearchingBoolean(false);
          }
        })
        .catch(() => {
          if (!abortController.signal.aborted) {
            setSearchResultsCollection([]);
            setIsSearchingBoolean(false);
          }
        });
    }, SEARCH_DEBOUNCE_IN_MILLISECONDS_QUANTITY);

    return () => {
      clearTimeout(debounceTimerReference);
      abortController.abort();
    };
  }, [activeLocaleIdentifier, activeSearchQueryLiteral]);

  const handleSearchInputChangeAction = useCallback(
    (changeEvent: React.ChangeEvent<HTMLInputElement>) => {
      const newSearchValueLiteral = changeEvent.target.value;
      setIsPanelDismissedBoolean(false);
      setActiveSearchQueryLiteral(newSearchValueLiteral);

      if (onSearchQueryChanged) {
        onSearchQueryChanged(newSearchValueLiteral);
      }

      if (newSearchValueLiteral.trim().length >= 3) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: WIDGET_MODULE_IDENTIFIER,
          operationCodeLiteral: SEARCH_QUERY_OPERATION_CODE,
          correlationIdentifier: ResolveCorrelationIdentifier(),
          messageContentLiteral: 'Consulta de búsqueda ciudadana emitida.',
          semanticIntentTag: 'UI_SEARCH_QUERY_INTENT',
          contextMetadataSnapshot: Object.freeze({
            queryLengthQuantity: newSearchValueLiteral.trim().length,
          }),
        });
      }
    },
    [onSearchQueryChanged],
  );

  const handleFocusAction = useCallback(() => {
    setIsPanelDismissedBoolean(false);
    activateHardwareFocusAction();

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'DEBUG',
      moduleIdentifierLiteral: WIDGET_MODULE_IDENTIFIER,
      operationCodeLiteral: SEARCH_FOCUS_OPERATION_CODE,
      correlationIdentifier: ResolveCorrelationIdentifier(),
      messageContentLiteral: 'Campo de búsqueda activado por ciudadano.',
      semanticIntentTag: 'UI_SEARCH_FOCUSED',
    });
  }, [activateHardwareFocusAction]);

  const handleResultSelectedAction = useCallback(() => {
    setIsPanelDismissedBoolean(true);
  }, []);

  const isFeedbackPanelVisibleBoolean = isInputFocusedBoolean && !isPanelDismissedBoolean;

  return (
    <div
      className={GlobalStyleClassMerger(
        'relative flex w-full items-center lg:w-auto',
        externalClassName,
      )}
    >
      <div
        className={GlobalStyleClassMerger(
          'relative flex min-h-[44px] w-full items-center rounded-md border px-3 py-1.5 transition-all duration-200 lg:w-64',
          isInputFocusedBoolean
            ? 'border-amber-500 bg-white ring-2 ring-amber-500/20 lg:w-72'
            : 'border-slate-300 bg-slate-100/80 hover:border-navy-900/40 hover:bg-white',
        )}
      >
        <Search className="mr-2 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <input
          ref={inputHardwareReference}
          type="search"
          role="searchbox"
          value={activeSearchQueryLiteral}
          onChange={handleSearchInputChangeAction}
          onFocus={handleFocusAction}
          onBlur={deactivateHardwareFocusAction}
          placeholder={placeholderLabelLiteral}
          aria-label={searchAriaLabelLiteral}
          className="w-full bg-transparent text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
        {!isInputFocusedBoolean && !activeSearchQueryLiteral && (
          <kbd className="ml-2 hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 lg:inline-block">
            {keyboardShortcutBadgeLiteral}
          </kbd>
        )}
      </div>

      <SearchFeedbackPanel
        isVisibleBoolean={isFeedbackPanelVisibleBoolean}
        isLoadingBoolean={isSearchingBoolean}
        queryLiteral={activeSearchQueryLiteral}
        searchingFeedbackLabelLiteral={searchingFeedbackLabelLiteral}
        activeLocaleIdentifier={activeLocaleIdentifier}
        resultsCollection={searchResultsCollection}
        onResultSelectedAction={handleResultSelectedAction}
      />
    </div>
  );
};
