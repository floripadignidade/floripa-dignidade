/**
 * @file apps/floripa-dignidade/src/app/api/search/logic/BuildPortalSearchIndex.ts
 * @section Search Gateway Logic - Localized Portal Index Builder (Atom)
 * @description Construye el índice de descubrimiento localizado (`ISearchIndexEntry[]`)
 * combinando las rutas cívicas del portal con comunicados, canales y cuadernos sectoriales
 * en `pt-BR`, `es-ES` y `en-US` para consumo directo por `@floripa-dignidade/search-engine`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0030.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import type { ISearchIndexEntry } from '@floripa-dignidade/search-engine';

import denunciaEnUs from '../../../[locale]/denuncia/i18n/en-US/denuncia.json';
import denunciaEsEs from '../../../[locale]/denuncia/i18n/es-ES/denuncia.json';
import denunciaPtBr from '../../../[locale]/denuncia/i18n/pt-BR/denuncia.json';
import identityEnUs from '../../../[locale]/identidad/i18n/en-US/identity.json';
import identityEsEs from '../../../[locale]/identidad/i18n/es-ES/identity.json';
import identityPtBr from '../../../[locale]/identidad/i18n/pt-BR/identity.json';
import pressEnUs from '../../../[locale]/prensa/i18n/en-US/press.json';
import pressEsEs from '../../../[locale]/prensa/i18n/es-ES/press.json';
import pressPtBr from '../../../[locale]/prensa/i18n/pt-BR/press.json';
import transparencyEnUs from '../../../[locale]/transparencia/i18n/en-US/transparency.json';
import transparencyEsEs from '../../../[locale]/transparencia/i18n/es-ES/transparency.json';
import transparencyPtBr from '../../../[locale]/transparencia/i18n/pt-BR/transparency.json';

interface ILocalizedCorpusBundle {
  readonly press: typeof pressPtBr;
  readonly transparency: typeof transparencyPtBr;
  readonly identity: typeof identityPtBr;
  readonly denuncia: typeof denunciaPtBr;
}

const PUBLIC_ACCESS_ROLE = IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS;

const CORPUS_BY_BASE_LANGUAGE_MAP = new ReadonlyMap<string, ILocalizedCorpusBundle>([
  [
    'pt',
    {
      press: pressPtBr,
      transparency: transparencyPtBr,
      identity: identityPtBr,
      denuncia: denunciaPtBr,
    },
  ],
  [
    'es',
    {
      press: pressEsEs,
      transparency: transparencyEsEs,
      identity: identityEsEs,
      denuncia: denunciaEsEs,
    },
  ],
  [
    'en',
    {
      press: pressEnUs,
      transparency: transparencyEnUs,
      identity: identityEnUs,
      denuncia: denunciaEnUs,
    },
  ],
]);

/**
 * Construye el catálogo de entradas indexables para búsqueda difusa en el idioma activo.
 *
 * @param localeIdentifier - Código BCP 47 validado contra `SupportedLocaleSchema`.
 * @returns {readonly ISearchIndexEntry[]} Entradas inmutables listas para `ExecuteFuzzySearch`.
 */
export const BuildPortalSearchIndex = (
  localeIdentifier: TSupportedLocale,
): readonly ISearchIndexEntry[] => {
  const baseLanguageCodeLiteral = localeIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  const corpusSnapshot =
    CORPUS_BY_BASE_LANGUAGE_MAP.get(baseLanguageCodeLiteral) ??
    (CORPUS_BY_BASE_LANGUAGE_MAP.get('pt') as ILocalizedCorpusBundle);

  const institutionalEntriesCollection: ISearchIndexEntry[] = [
    {
      entryIdentifier: 'page-identity',
      entityCategoryLiteral: 'INSTITUTIONAL_PAGE',
      titleLiteral: corpusSnapshot.identity.metadata.pageTitleLiteral,
      summarySnippetLiteral: corpusSnapshot.identity.metadata.pageDescriptionLiteral,
      targetRoutePathLiteral: `/${localeIdentifier}/identidad`,
      searchableKeywordsCollection: [
        'identidade',
        'identidad',
        'identity',
        'mrosc',
        'osc',
        'pão',
        'teto',
        'lei',
      ],
      minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
      discoveryRelevanceWeightScore: 0.95,
    },
    {
      entryIdentifier: 'page-transparency',
      entityCategoryLiteral: 'TRANSPARENCY_REPORT',
      titleLiteral: corpusSnapshot.transparency.metadata.pageTitleLiteral,
      summarySnippetLiteral: corpusSnapshot.transparency.metadata.pageDescriptionLiteral,
      targetRoutePathLiteral: `/${localeIdentifier}/transparencia`,
      searchableKeywordsCollection: [
        'transparência',
        'transparencia',
        'transparency',
        'secretarias',
        'lai',
      ],
      minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
      discoveryRelevanceWeightScore: 0.95,
    },
    {
      entryIdentifier: 'page-press',
      entityCategoryLiteral: 'NEWS_ARTICLE',
      titleLiteral: corpusSnapshot.press.metadata.pageTitleLiteral,
      summarySnippetLiteral: corpusSnapshot.press.metadata.pageDescriptionLiteral,
      targetRoutePathLiteral: `/${localeIdentifier}/prensa`,
      searchableKeywordsCollection: [
        'imprensa',
        'prensa',
        'press',
        'notícias',
        'noticias',
        'dossiê',
      ],
      minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
      discoveryRelevanceWeightScore: 0.9,
    },
    {
      entryIdentifier: 'page-denuncia',
      entityCategoryLiteral: 'INSTITUTIONAL_PAGE',
      titleLiteral: corpusSnapshot.denuncia.metadata.pageTitleLiteral,
      summarySnippetLiteral: corpusSnapshot.denuncia.metadata.pageDescriptionLiteral,
      targetRoutePathLiteral: `/${localeIdentifier}/denuncia`,
      searchableKeywordsCollection: [
        'denúncia',
        'denuncia',
        'report',
        'lgpd',
        'direitos humanos',
        'whatsapp',
      ],
      minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
      discoveryRelevanceWeightScore: 0.95,
    },
    {
      entryIdentifier: 'page-observatory',
      entityCategoryLiteral: 'PUBLIC_EXPENDITURE',
      titleLiteral: 'Observatório de Gastos Públicos — Florianópolis',
      summarySnippetLiteral:
        corpusSnapshot.denuncia.intakeChannels.channelsCollection[1]?.descriptionLiteral ?? '',
      targetRoutePathLiteral: `/${localeIdentifier}/observatorio/gastos-publicos`,
      searchableKeywordsCollection: [
        'observatório',
        'observatorio',
        'gastos',
        'contratos',
        'orçamento',
        'pmf',
      ],
      minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
      discoveryRelevanceWeightScore: 1,
    },
  ];

  const pressEntriesCollection: ISearchIndexEntry[] =
    corpusSnapshot.press.featuredBriefings.briefingsCollection.map((briefingItem) => ({
      entryIdentifier: briefingItem.briefingIdentifier,
      entityCategoryLiteral: 'NEWS_ARTICLE',
      titleLiteral: briefingItem.headlineLiteral,
      summarySnippetLiteral: briefingItem.summaryLiteral,
      targetRoutePathLiteral: `/${localeIdentifier}${briefingItem.targetPathLiteral}`,
      searchableKeywordsCollection: [
        briefingItem.categoryBadgeLiteral,
        briefingItem.sourceReferenceLiteral,
      ],
      minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
      discoveryRelevanceWeightScore: 0.85,
    }));

  const transparencyArticlesCollection: ISearchIndexEntry[] =
    corpusSnapshot.transparency.secretariatsSection.secretariatsCollection.flatMap((secretariat) =>
      secretariat.articlesCollection.map((articleItem) => ({
        entryIdentifier: articleItem.articleIdentifier,
        entityCategoryLiteral: 'TRANSPARENCY_REPORT' as const,
        titleLiteral: articleItem.headlineLiteral,
        summarySnippetLiteral: articleItem.summaryLiteral,
        targetRoutePathLiteral: `/${localeIdentifier}${articleItem.targetActionPathLiteral}`,
        searchableKeywordsCollection: [
          secretariat.secretariatNameLiteral,
          articleItem.sourceReferenceLiteral,
        ],
        minimumRequiredRoleLiteral: PUBLIC_ACCESS_ROLE,
        discoveryRelevanceWeightScore: 0.8,
      })),
    );

  return Object.freeze([
    ...institutionalEntriesCollection,
    ...pressEntriesCollection,
    ...transparencyArticlesCollection,
  ]);
};
