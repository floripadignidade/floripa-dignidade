/**
 * @file apps/floripa-dignidade/src/app/api/search/logic/BuildPortalSearchIndex.ts
 * @section Search Gateway Logic - Localized Portal Index Builder (Atom)
 * @description Construye el índice de descubrimiento localizado (`ISearchableEntity[]`)
 * combinando las rutas cívicas del portal con comunicados, canales y cuadernos sectoriales
 * en `pt-BR`, `es-ES` y `en-US` conforme a `SearchIndexSchema`.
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
import {
  type ISearchableEntity,
  SearchableEntityIdentifierSchema,
  type SearchEntityCategory,
} from '@floripa-dignidade/search-engine';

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

interface ISearchEntryDraft {
  readonly sequenceNumberNumeric: number;
  readonly entityCategoryLiteral: SearchEntityCategory;
  readonly titleLiteral: string;
  readonly descriptionLiteral: string;
  readonly internalPathRouteLiteral: string;
  readonly indexKeywordsCollection: readonly string[];
  readonly discoveryRelevanceWeightScore: number;
}

const PUBLIC_ACCESS_ROLE = IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS;

const CORPUS_BY_BASE_LANGUAGE_MAP = new Map<string, ILocalizedCorpusBundle>([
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

const buildBoundedTitleLiteral = (rawTitleLiteral: string): string => {
  const trimmedLiteral = rawTitleLiteral.trim();
  return trimmedLiteral.length <= 150 ? trimmedLiteral : `${trimmedLiteral.slice(0, 147)}...`;
};

const buildBoundedSnippetLiteral = (rawDescriptionLiteral: string): string => {
  const trimmedLiteral = rawDescriptionLiteral.trim();
  return trimmedLiteral.length <= 300 ? trimmedLiteral : `${trimmedLiteral.slice(0, 297)}...`;
};

const createSearchableEntityAction = (draftSnapshot: ISearchEntryDraft): ISearchableEntity =>
  Object.freeze({
    searchableEntityIdentifier: SearchableEntityIdentifierSchema.parse(
      `70000000-0000-4000-8000-${String(draftSnapshot.sequenceNumberNumeric).padStart(12, '0')}`,
    ),
    titleLiteral: buildBoundedTitleLiteral(draftSnapshot.titleLiteral),
    indexKeywordsCollection: Object.freeze(
      draftSnapshot.indexKeywordsCollection.filter((keyword) => keyword.trim().length > 0),
    ),
    contentDescriptionSnippet: buildBoundedSnippetLiteral(draftSnapshot.descriptionLiteral),
    internalPathRouteLiteral: draftSnapshot.internalPathRouteLiteral,
    requiredAuthorityRole: PUBLIC_ACCESS_ROLE,
    entityCategoryLiteral: draftSnapshot.entityCategoryLiteral,
    discoveryRelevanceWeightScore: draftSnapshot.discoveryRelevanceWeightScore,
  });

/**
 * Construye el catálogo de entradas indexables para búsqueda difusa en el idioma activo.
 *
 * @param localeIdentifier - Código BCP 47 validado contra `SupportedLocaleSchema`.
 * @returns {readonly ISearchableEntity[]} Entradas inmutables listas para `ExecuteFuzzySearch`.
 */
export const BuildPortalSearchIndex = (
  localeIdentifier: TSupportedLocale,
): readonly ISearchableEntity[] => {
  const baseLanguageCodeLiteral = localeIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  const corpusSnapshot =
    CORPUS_BY_BASE_LANGUAGE_MAP.get(baseLanguageCodeLiteral) ??
    (CORPUS_BY_BASE_LANGUAGE_MAP.get('pt') as ILocalizedCorpusBundle);

  let nextSequenceNumeric = 1;
  const allocateSequenceAction = (): number => {
    const currentNumeric = nextSequenceNumeric;
    nextSequenceNumeric += 1;
    return currentNumeric;
  };

  const institutionalEntriesCollection: ISearchableEntity[] = [
    createSearchableEntityAction({
      sequenceNumberNumeric: allocateSequenceAction(),
      entityCategoryLiteral: 'INSTITUTIONAL_CONTENT',
      titleLiteral: corpusSnapshot.identity.metadata.pageTitleLiteral,
      descriptionLiteral: corpusSnapshot.identity.metadata.pageDescriptionLiteral,
      internalPathRouteLiteral: `/${localeIdentifier}/identidad`,
      indexKeywordsCollection: [
        'identidade',
        'identidad',
        'identity',
        'mrosc',
        'osc',
        'pão',
        'teto',
        'lei',
      ],
      discoveryRelevanceWeightScore: 0.95,
    }),
    createSearchableEntityAction({
      sequenceNumberNumeric: allocateSequenceAction(),
      entityCategoryLiteral: 'INSTITUTIONAL_CONTENT',
      titleLiteral: corpusSnapshot.transparency.metadata.pageTitleLiteral,
      descriptionLiteral: corpusSnapshot.transparency.metadata.pageDescriptionLiteral,
      internalPathRouteLiteral: `/${localeIdentifier}/transparencia`,
      indexKeywordsCollection: [
        'transparência',
        'transparencia',
        'transparency',
        'secretarias',
        'lai',
      ],
      discoveryRelevanceWeightScore: 0.95,
    }),
    createSearchableEntityAction({
      sequenceNumberNumeric: allocateSequenceAction(),
      entityCategoryLiteral: 'NEWS_ARTICLE',
      titleLiteral: corpusSnapshot.press.metadata.pageTitleLiteral,
      descriptionLiteral: corpusSnapshot.press.metadata.pageDescriptionLiteral,
      internalPathRouteLiteral: `/${localeIdentifier}/prensa`,
      indexKeywordsCollection: ['imprensa', 'prensa', 'press', 'notícias', 'noticias', 'dossiê'],
      discoveryRelevanceWeightScore: 0.9,
    }),
    createSearchableEntityAction({
      sequenceNumberNumeric: allocateSequenceAction(),
      entityCategoryLiteral: 'HUMAN_RIGHTS_REPORT',
      titleLiteral: corpusSnapshot.denuncia.metadata.pageTitleLiteral,
      descriptionLiteral: corpusSnapshot.denuncia.metadata.pageDescriptionLiteral,
      internalPathRouteLiteral: `/${localeIdentifier}/denuncia`,
      indexKeywordsCollection: [
        'denúncia',
        'denuncia',
        'report',
        'lgpd',
        'direitos humanos',
        'whatsapp',
      ],
      discoveryRelevanceWeightScore: 0.95,
    }),
    createSearchableEntityAction({
      sequenceNumberNumeric: allocateSequenceAction(),
      entityCategoryLiteral: 'INSTITUTIONAL_CONTENT',
      titleLiteral: 'Observatório de Gastos Públicos — Florianópolis',
      descriptionLiteral:
        corpusSnapshot.denuncia.intakeChannels.channelsCollection[1]?.descriptionLiteral ??
        corpusSnapshot.transparency.hero.leadDescriptionLiteral,
      internalPathRouteLiteral: `/${localeIdentifier}/observatorio/gastos-publicos`,
      indexKeywordsCollection: [
        'observatório',
        'observatorio',
        'gastos',
        'contratos',
        'orçamento',
        'pmf',
      ],
      discoveryRelevanceWeightScore: 1,
    }),
  ];

  const pressEntriesCollection: ISearchableEntity[] =
    corpusSnapshot.press.featuredBriefings.briefingsCollection.map((briefingItem) =>
      createSearchableEntityAction({
        sequenceNumberNumeric: allocateSequenceAction(),
        entityCategoryLiteral: 'NEWS_ARTICLE',
        titleLiteral: briefingItem.headlineLiteral,
        descriptionLiteral: briefingItem.summaryLiteral,
        internalPathRouteLiteral: `/${localeIdentifier}${briefingItem.targetPathLiteral}`,
        indexKeywordsCollection: [
          briefingItem.categoryBadgeLiteral,
          briefingItem.sourceReferenceLiteral,
        ],
        discoveryRelevanceWeightScore: 0.85,
      }),
    );

  const transparencyArticlesCollection: ISearchableEntity[] =
    corpusSnapshot.transparency.secretariatsSection.secretariatsCollection.flatMap((secretariat) =>
      secretariat.articlesCollection.map((articleItem) =>
        createSearchableEntityAction({
          sequenceNumberNumeric: allocateSequenceAction(),
          entityCategoryLiteral: 'INSTITUTIONAL_CONTENT',
          titleLiteral: articleItem.headlineLiteral,
          descriptionLiteral: articleItem.summaryLiteral,
          internalPathRouteLiteral: `/${localeIdentifier}${articleItem.targetActionPathLiteral}`,
          indexKeywordsCollection: [
            secretariat.secretariatNameLiteral,
            articleItem.sourceReferenceLiteral,
          ],
          discoveryRelevanceWeightScore: 0.8,
        }),
      ),
    );

  return Object.freeze([
    ...institutionalEntriesCollection,
    ...pressEntriesCollection,
    ...transparencyArticlesCollection,
  ]);
};
