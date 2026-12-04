/**
 * @file libs/shared/ui-foundry/src/lib/molecules/logic/SearchWidgetPresentationHelpers.ts
 * @section UI Foundry Logic - Search Widget Presentation & API Helpers (Atom)
 * @description Provee consulta segura hacia `/api/search`, agrupación por categoría de
 * entidad, etiquetas localizadas (`pt-BR`, `es-ES`, `en-US`) y cálculo cíclico de índices
 * de teclado (`ArrowDown` / `ArrowUp`) manteniendo `GlobalSearchWidget` y `SearchFeedbackPanel`
 * dentro de los límites SRP.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ResolveCorrelationIdentifier } from '@floripa-dignidade/telemetry';

export interface ISearchFeedbackResultItem {
  readonly entryIdentifier: string;
  readonly entityCategoryLiteral: string;
  readonly titleLiteral: string;
  readonly summarySnippetLiteral: string;
  readonly targetRoutePathLiteral: string;
}

export interface ISearchGroupedResultsSection {
  readonly entityCategoryLiteral: string;
  readonly headingLabelLiteral: string;
  readonly itemsCollection: readonly {
    readonly itemSnapshot: ISearchFeedbackResultItem;
    readonly flatIndexNumeric: number;
  }[];
}

interface ISearchGatewayResponse {
  readonly isOperationSuccessfulBoolean?: boolean;
  readonly resultsCollection?: readonly ISearchFeedbackResultItem[];
}

const DEFAULT_EMPTY_SEARCH_MESSAGE_LITERAL = 'Nenhum resultado encontrado para esta busca.';

const EMPTY_SEARCH_MESSAGES_BY_BASE_LANGUAGE: ReadonlyMap<string, string> = new Map<string, string>(
  [
    ['pt', DEFAULT_EMPTY_SEARCH_MESSAGE_LITERAL],
    ['es', 'No se encontraron resultados para esta búsqueda.'],
    ['en', 'No matching results found for this search.'],
  ],
);

const CATEGORY_LABELS_BY_BASE_LANGUAGE: Readonly<Record<string, Readonly<Record<string, string>>>> =
  Object.freeze({
    pt: Object.freeze({
      INSTITUTIONAL_CONTENT: 'Transparência e Páginas Cívicas',
      NEWS_ARTICLE: 'Imprensa e Boletins',
      HUMAN_RIGHTS_REPORT: 'Direitos Humanos e Denúncia',
      PUBLIC_EXPENDITURE: 'Gastos Públicos',
      TERRITORIAL_SECTOR: 'Setores Territoriais',
    }),
    es: Object.freeze({
      INSTITUTIONAL_CONTENT: 'Transparencia y Páginas Cívicas',
      NEWS_ARTICLE: 'Prensa y Boletines',
      HUMAN_RIGHTS_REPORT: 'Derechos Humanos y Denuncia',
      PUBLIC_EXPENDITURE: 'Gastos Públicos',
      TERRITORIAL_SECTOR: 'Sectores Territoriales',
    }),
    en: Object.freeze({
      INSTITUTIONAL_CONTENT: 'Transparency & Civic Pages',
      NEWS_ARTICLE: 'Press & Briefings',
      HUMAN_RIGHTS_REPORT: 'Human Rights & Reporting',
      PUBLIC_EXPENDITURE: 'Public Expenditures',
      TERRITORIAL_SECTOR: 'Territorial Sectors',
    }),
  });

/**
 * Consulta `/api/search` con correlación distribuida y cancelación `AbortSignal`.
 *
 * @param trimmedQueryLiteral - Término de búsqueda depurado (`>= 2` caracteres).
 * @param activeLocaleIdentifier - Código BCP 47 activo.
 * @param abortSignal - Señal de cancelación ante nueva pulsación.
 * @returns {Promise<readonly ISearchFeedbackResultItem[]>} Resultados tipados.
 */
export const fetchPortalSearchResultsAction = async (
  trimmedQueryLiteral: string,
  activeLocaleIdentifier: string,
  abortSignal: AbortSignal,
): Promise<readonly ISearchFeedbackResultItem[]> => {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const endpointUrlLiteral =
    `/api/search?query=${encodeURIComponent(trimmedQueryLiteral)}` +
    `&locale=${encodeURIComponent(activeLocaleIdentifier)}&limit=6`;

  const searchResponse = await globalThis.fetch(endpointUrlLiteral, {
    method: 'GET',
    headers: {
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    signal: abortSignal,
  });

  if (!searchResponse.ok) {
    return [];
  }

  const payloadSnapshot = (await searchResponse.json()) as ISearchGatewayResponse;
  return payloadSnapshot.resultsCollection ?? [];
};

/**
 * Resuelve el mensaje localizado cuando no existen coincidencias.
 *
 * @param activeLocaleIdentifier - Código BCP 47 activo.
 * @returns {string} Mensaje accesible localizado.
 */
export const resolveEmptySearchLabelLiteral = (activeLocaleIdentifier: string): string => {
  const baseLanguageLiteral = activeLocaleIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  return (
    EMPTY_SEARCH_MESSAGES_BY_BASE_LANGUAGE.get(baseLanguageLiteral) ??
    DEFAULT_EMPTY_SEARCH_MESSAGE_LITERAL
  );
};

/**
 * Resuelve la etiqueta legible de una categoría de entidad para agrupar resultados.
 *
 * @param entityCategoryLiteral - Categoría técnica devuelta por `/api/search`.
 * @param activeLocaleIdentifier - Código BCP 47 activo.
 * @returns {string} Etiqueta localizada de grupo.
 */
export const resolveSearchCategoryHeadingLiteral = (
  entityCategoryLiteral: string,
  activeLocaleIdentifier: string,
): string => {
  const baseLanguageLiteral = activeLocaleIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  const languageMapping =
    CATEGORY_LABELS_BY_BASE_LANGUAGE[baseLanguageLiteral] ?? CATEGORY_LABELS_BY_BASE_LANGUAGE['pt'];

  return languageMapping?.[entityCategoryLiteral] ?? entityCategoryLiteral;
};

/**
 * Agrupa resultados por `entityCategoryLiteral` asignando índices planos continuos para teclado.
 *
 * @param resultsCollection - Lista ordenada devuelta por `ExecuteFuzzySearch`.
 * @param activeLocaleIdentifier - Código BCP 47 activo.
 * @returns {readonly ISearchGroupedResultsSection[]} Secciones clasificadas e inmutables.
 */
export const groupSearchResultsByCategoryAction = (
  resultsCollection: readonly ISearchFeedbackResultItem[],
  activeLocaleIdentifier: string,
): readonly ISearchGroupedResultsSection[] => {
  const sectionsByCategoryMap = new Map<
    string,
    {
      readonly itemSnapshot: ISearchFeedbackResultItem;
      readonly flatIndexNumeric: number;
    }[]
  >();

  resultsCollection.forEach((itemSnapshot, flatIndexNumeric) => {
    const existingGroup = sectionsByCategoryMap.get(itemSnapshot.entityCategoryLiteral) ?? [];
    existingGroup.push({ itemSnapshot, flatIndexNumeric });
    sectionsByCategoryMap.set(itemSnapshot.entityCategoryLiteral, existingGroup);
  });

  return Object.freeze(
    Array.from(sectionsByCategoryMap.entries()).map(([entityCategoryLiteral, itemsCollection]) =>
      Object.freeze({
        entityCategoryLiteral,
        headingLabelLiteral: resolveSearchCategoryHeadingLiteral(
          entityCategoryLiteral,
          activeLocaleIdentifier,
        ),
        itemsCollection: Object.freeze(itemsCollection),
      }),
    ),
  );
};
