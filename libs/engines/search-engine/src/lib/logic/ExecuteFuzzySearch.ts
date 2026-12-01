/**
 * @file libs/engines/search-engine/src/lib/logic/ExecuteFuzzySearch.ts
 * @section Discovery Logic - Universal Discovery Orchestrator (Master)
 * @description Orquestador principal encargado de coordinar la búsqueda institucional
 * con control de acceso jerárquico (RBAC). Valida parámetros y límite máximo mediante
 * `ValidateSearchRequestInput`, filtra el índice con `FilterSearchIndexByAuthority`
 * propagando correlación, ejecuta `ExecuteTechnicalFuzzySearch` ponderado por
 * `discoveryRelevanceWeightScore` y contiene errores en `NormalizeSearchOrchestrationError`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { IDENTITY_ACCESS_ROLES_COLLECTION } from '@floripa-dignidade/contracts';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ExecuteTechnicalFuzzySearch } from '../drivers/ExecuteTechnicalFuzzySearch';
import defaultSearchDictionarySnapshot from '../i18n/pt-BR/search.json';
import { SearchEngineI18nSchema } from '../i18n/SearchEngineI18n.schema';
import {
  type ISearchableEntity,
  type SearchAuthorityRole,
  SearchResponseSchema,
} from '../schemas/SearchEngine.schema';
import { FilterSearchIndexByAuthority } from './atomic/FilterSearchIndexByAuthority';
import { NormalizeSearchOrchestrationError } from './atomic/NormalizeSearchOrchestrationError';
import { ValidateSearchRequestInput } from './atomic/ValidateSearchRequestInput';

const SEARCH_ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'UNIVERSAL_SEARCH_ENGINE_ORCHESTRATOR',
);
const DISCOVERY_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_FUZZY_DISCOVERY_TRANSACTION',
);
const SEARCH_DISCOVERY_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'SEARCH_DISCOVERY_NOMINAL',
);
const SEARCH_COMPLETED_TELEMETRY_LITERAL = SearchEngineI18nSchema.parse(
  defaultSearchDictionarySnapshot,
).logs.SEARCH_COMPLETED;

/**
 * @interface IExecuteFuzzySearchOptions
 * @description Opciones extensibles opcionales para límite de resultados y trazabilidad distribuida.
 */
export interface IExecuteFuzzySearchOptions {
  readonly maximumResultsLimitQuantity?: number | undefined;
  readonly correlationIdentifier?: string | undefined;
}

/**
 * Ejecuta una búsqueda difusa integral respetando la jerarquía RBAC (`Security-by-Design`:
 * el filtrado ocurre antes de que Fuse.js indexe los elementos).
 *
 * @param searchQueryLiteral - Cadena de búsqueda ingresada por el ciudadano.
 * @param completeIndexCollection - Universo total de entidades indexadas.
 * @param authenticatedUserAuthorityRole - Rango de autoridad del actor (Default: `'IDENTITY_ANONYMOUS'`).
 * @param executionOptionsSnapshot - Opciones opcionales de límite de hallazgos y correlación SRE.
 * @returns {Promise<ISearchableEntity[]>} Resultados filtrados, ponderados y certificados.
 * @throws {ValidationException} Si los parámetros o el resultado violan el contrato estructural.
 * @throws {InternalSystemException} Si el motor de computación difusa colapsa.
 */
export const ExecuteFuzzySearch = async (
  searchQueryLiteral: string,
  completeIndexCollection: readonly ISearchableEntity[],
  authenticatedUserAuthorityRole: SearchAuthorityRole = IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
  executionOptionsSnapshot?: IExecuteFuzzySearchOptions,
): Promise<ISearchableEntity[]> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    executionOptionsSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    SEARCH_ORCHESTRATOR_IDENTIFIER,
    DISCOVERY_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ISearchableEntity[]> => {
      try {
        const validatedParametersSnapshot = ValidateSearchRequestInput(
          searchQueryLiteral,
          completeIndexCollection,
          authenticatedUserAuthorityRole,
          correlationIdentifier,
          executionOptionsSnapshot?.maximumResultsLimitQuantity,
        );

        const authorizedEntityCollection = FilterSearchIndexByAuthority(
          validatedParametersSnapshot.completeIndexCollection,
          validatedParametersSnapshot.authenticatedUserAuthorityRole,
          correlationIdentifier,
        );

        const maximumResultsLimitQuantity =
          executionOptionsSnapshot?.maximumResultsLimitQuantity ??
          validatedParametersSnapshot.maximumResultsLimitQuantity;

        const rawMatchResultsCollection = await ExecuteTechnicalFuzzySearch(
          validatedParametersSnapshot.searchQueryLiteral,
          authorizedEntityCollection,
          {
            correlationIdentifier,
            ...(maximumResultsLimitQuantity !== undefined && {
              maximumResultsLimitQuantity,
            }),
          },
        );

        const validatedDiscoveryResults = SearchResponseSchema.parse(rawMatchResultsCollection);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: SEARCH_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: SEARCH_DISCOVERY_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: SEARCH_COMPLETED_TELEMETRY_LITERAL,
          semanticIntentTag: 'USER_CONTENT_DISCOVERY',
          contextMetadataSnapshot: Object.freeze({
            queryLengthQuantity: validatedParametersSnapshot.searchQueryLiteral.length,
            resultsFoundQuantity: validatedDiscoveryResults.length,
            actorAuthorityRoleLiteral: validatedParametersSnapshot.authenticatedUserAuthorityRole,
            preFilterIndexSizeQuantity: completeIndexCollection.length,
          }),
        });

        return [...validatedDiscoveryResults];
      } catch (caughtExecutionError: unknown) {
        throw NormalizeSearchOrchestrationError(
          caughtExecutionError,
          SEARCH_ORCHESTRATOR_IDENTIFIER,
          correlationIdentifier,
          searchQueryLiteral,
        );
      }
    },
  );
};
