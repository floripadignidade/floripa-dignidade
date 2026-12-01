/**
 * @file libs/engines/search-engine/src/lib/drivers/ExecuteTechnicalFuzzySearch.ts
 * @section Search Engine Drivers - Fuse.js Technical Driver
 * @description Ejecuta la búsqueda difusa en memoria sobre colecciones autorizadas por
 * RBAC ponderando la similitud textual de Fuse.js con `discoveryRelevanceWeightScore`,
 * acota resultados tras la ordenación y emite trazabilidad SRE bajo `TraceExecutionTime`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Rendimiento y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Fuse, { type FuseResult } from 'fuse.js';

import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { GLOBAL_FUSE_CONFIGURATION_OPTIONS } from '../constants/SearchEngineConfiguration';
import type { ISearchableEntity } from '../schemas/SearchEngine.schema';
import {
  type ITechnicalFuzzySearchOptions,
  TechnicalFuzzySearchOptionsSchema,
} from './schemas/TechnicalFuzzySearch.schema';

export type { ITechnicalFuzzySearchOptions };

const DRIVER_MODULE_IDENTIFIER: ModuleIdentifier =
  ModuleIdentifierSchema.parse('FUSE_SEARCH_DRIVER_ATOM');
const FUZZY_COMPUTATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_FUZZY_ALGORITHM_COMPUTATION',
);
const FUZZY_MATCH_COMPLETED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('FUZZY_MATCH_COMPLETED');
const FUZZY_OPTIONS_INVALID_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'FUZZY_SEARCH_OPTIONS_INVALID',
);
const FUZZY_DRIVER_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'FUZZY_SEARCH_DRIVER_FAULT',
);
const TEXT_SIMILARITY_RANK_WEIGHT_NUMERIC = 0.75;
const EDITORIAL_RELEVANCE_RANK_WEIGHT_NUMERIC = 0.25;

const computeWeightedMatchScoreNumeric = (
  matchResultSnapshot: FuseResult<ISearchableEntity>,
): number => {
  const textSimilarityNumeric = 1 - (matchResultSnapshot.score ?? 0);
  const editorialWeightNumeric = matchResultSnapshot.item.discoveryRelevanceWeightScore;

  return (
    textSimilarityNumeric * TEXT_SIMILARITY_RANK_WEIGHT_NUMERIC +
    editorialWeightNumeric * EDITORIAL_RELEVANCE_RANK_WEIGHT_NUMERIC
  );
};

const rankAndLimitMatchesAction = (
  rawMatchResultsCollection: readonly FuseResult<ISearchableEntity>[],
  maximumResultsLimitQuantity: number | undefined,
): ISearchableEntity[] => {
  const sortedMatchesCollection = [...rawMatchResultsCollection].sort(
    (leftMatchSnapshot, rightMatchSnapshot) =>
      computeWeightedMatchScoreNumeric(rightMatchSnapshot) -
      computeWeightedMatchScoreNumeric(leftMatchSnapshot),
  );

  const boundedMatchesCollection =
    maximumResultsLimitQuantity !== undefined
      ? sortedMatchesCollection.slice(0, maximumResultsLimitQuantity)
      : sortedMatchesCollection;

  return boundedMatchesCollection.map((matchResultSnapshot) => matchResultSnapshot.item);
};

const validateFuzzyDriverOptionsAction = (
  trimmedQueryLiteral: string,
  executionOptionsSnapshot: ITechnicalFuzzySearchOptions,
  correlationIdentifier: CorrelationIdentifier,
) => {
  const optionsValidationResult = TechnicalFuzzySearchOptionsSchema.safeParse({
    searchQueryLiteral: trimmedQueryLiteral,
    maximumResultsLimitQuantity: executionOptionsSnapshot.maximumResultsLimitQuantity,
    correlationIdentifier,
  });

  if (optionsValidationResult.success) {
    return optionsValidationResult.data;
  }

  const validationIssuesCollection = optionsValidationResult.error.flatten();

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
    operationCodeLiteral: FUZZY_OPTIONS_INVALID_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Ejecución difusa rechazada por consulta excesiva u opciones de búsqueda inválidas.',
    semanticIntentTag: 'SEARCH_DRIVER_VALIDATION_WARNING',
    contextMetadataSnapshot: Object.freeze({ validationIssuesCollection }),
  });

  const validationException = new ValidationException('SEARCH_DRIVER_OPTIONS_INVALID', {
    validationIssuesCollection,
    correlationIdentifier,
  });

  ReportForensicException(validationException, correlationIdentifier);
  throw validationException;
};

const handleFuzzyDriverErrorAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const normalizedException = new InternalSystemException('FUZZY_SEARCH_DRIVER_EXECUTION_FAILURE', {
    originalErrorLiteral:
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError),
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
    operationCodeLiteral: FUZZY_DRIVER_FAULT_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo crítico durante la ejecución del algoritmo de búsqueda difusa.',
    semanticIntentTag: 'SEARCH_DRIVER_FAULT',
    contextMetadataSnapshot: Object.freeze({
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Ejecuta búsqueda difusa Fuse.js ponderada por `discoveryRelevanceWeightScore`.
 *
 * @param searchQueryLiteral - Término de búsqueda ingresado por el usuario.
 * @param searchableEntityCollection - Entidades previamente filtradas por RBAC.
 * @param executionOptionsSnapshot - Opciones opcionales de límite y correlación.
 * @returns {Promise<ISearchableEntity[]>} Hallazgos ordenados por relevancia ponderada.
 */
export const ExecuteTechnicalFuzzySearch = async (
  searchQueryLiteral: string,
  searchableEntityCollection: readonly ISearchableEntity[],
  executionOptionsSnapshot: ITechnicalFuzzySearchOptions = {},
): Promise<ISearchableEntity[]> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    executionOptionsSnapshot.correlationIdentifier,
  );
  const trimmedQueryLiteral = searchQueryLiteral.trim();
  if (trimmedQueryLiteral.length === 0 || searchableEntityCollection.length === 0) {
    return [];
  }

  const { searchQueryLiteral: validatedQueryLiteral, maximumResultsLimitQuantity } =
    validateFuzzyDriverOptionsAction(
      trimmedQueryLiteral,
      executionOptionsSnapshot,
      correlationIdentifier,
    );

  return await TraceExecutionTime(
    DRIVER_MODULE_IDENTIFIER,
    FUZZY_COMPUTATION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ISearchableEntity[]> => {
      try {
        const discoveryEngineInstance = new Fuse<ISearchableEntity>(
          searchableEntityCollection,
          GLOBAL_FUSE_CONFIGURATION_OPTIONS,
        );
        const rawMatchResultsCollection = discoveryEngineInstance.search(validatedQueryLiteral);
        const matchedEntitiesCollection = rankAndLimitMatchesAction(
          rawMatchResultsCollection,
          maximumResultsLimitQuantity,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
          operationCodeLiteral: FUZZY_MATCH_COMPLETED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: `Búsqueda difusa completada. Hallazgos: [${matchedEntitiesCollection.length}].`,
          semanticIntentTag: 'SEARCH_FUZZY_MATCH_COMPLETED',
          contextMetadataSnapshot: Object.freeze({
            queryLengthQuantity: validatedQueryLiteral.length,
            indexedEntitiesQuantity: searchableEntityCollection.length,
            resultsCountQuantity: matchedEntitiesCollection.length,
          }),
        });

        return matchedEntitiesCollection;
      } catch (caughtExecutionError: unknown) {
        throw handleFuzzyDriverErrorAction(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
