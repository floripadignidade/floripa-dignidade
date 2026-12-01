/**
 * @file libs/shared/state-store/src/lib/slices/createReputationSlice.ts
 * @section Shared State Store - Reputation and Impact Cache Slice
 * @description Gestiona la identidad de reputación del actor y la caché local de indicadores
 * de impacto bajo validación estricta de rango `[0, 1]` para preservar la integridad de
 * rehidratación (ADR 0025).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';
import type { StateCreator } from 'zustand';

import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import type { IGlobalStateADN } from '../schemas/GlobalState.schema';

const REPUTATION_SLICE_MODULE_IDENTIFIER: ModuleIdentifier =
  ModuleIdentifierSchema.parse('STATE_REPUTATION_SLICE');

const emitReputationWarningAction = (
  operationCodeLiteral: string,
  messageContentLiteral: string,
  metadataSnapshot: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: REPUTATION_SLICE_MODULE_IDENTIFIER,
    operationCodeLiteral: OperationCodeSchema.parse(operationCodeLiteral),
    correlationIdentifier: GenerateCorrelationIdentifier(),
    messageContentLiteral,
    semanticIntentTag: 'STATE_MUTATION_CONTRACT_WARNING',
    contextMetadataSnapshot: Object.freeze(metadataSnapshot),
  });
};

const clampUnitIntervalScoreAction = (rawScoreNumeric: number): number =>
  Math.min(1, Math.max(0, rawScoreNumeric));

/**
 * @interface IReputationActions
 * @description Contrato inmutable para las operaciones de mutación de reputación y caché.
 */
export interface IReputationActions {
  /** Actualiza el peso de autoridad acotado a `[0, 1]` e infiere verificación (`>= 0.5`). */
  readonly UpdateActorAuthorityWeightAction: (weightNumeric: number) => void;
  /** Registra en caché local un indicador de impacto validando finitud y acotando a `[0, 1]`. */
  readonly CacheImpactIndicatorAction: (
    entityIdentifierLiteral: string,
    weightedTrustScoreNumeric: number,
    communityConsensusIndexNumeric: number,
  ) => void;
}

/**
 * @name TReputationSlice
 * @description Unión inmutable de los dominios de Identidad, Caché de Impacto y Acciones.
 */
export type TReputationSlice = IGlobalStateADN['identity'] &
  IGlobalStateADN['impactCache'] &
  IReputationActions;

/**
 * Crea el segmento de reputación y caché de indicadores de impacto para Zustand.
 *
 * @param set - Mutador atómico proporcionado por Zustand.
 * @returns {TReputationSlice} Estado inicial y acciones validadas de reputación.
 */
export const createReputationSlice: StateCreator<TReputationSlice, [], [], TReputationSlice> = (
  set,
) => ({
  actorAuthorityWeightNumeric: 0.1,
  isVerifiedHumanBoolean: false,
  lastViewedIndicatorsMapping: {},

  UpdateActorAuthorityWeightAction: (weightNumeric: number): void => {
    const validationResult = z.number().finite().min(0).max(1).safeParse(weightNumeric);
    if (!validationResult.success) {
      emitReputationWarningAction(
        'REPUTATION_AUTHORITY_WEIGHT_VIOLATION',
        'Peso de autoridad fuera de rango [0, 1]; mutación descartada.',
        { validationIssuesCollection: validationResult.error.flatten().formErrors },
      );
      return;
    }

    const validatedWeightNumeric = validationResult.data;
    set({
      actorAuthorityWeightNumeric: validatedWeightNumeric,
      isVerifiedHumanBoolean: validatedWeightNumeric >= 0.5,
    });
  },

  CacheImpactIndicatorAction: (
    entityIdentifierLiteral: string,
    weightedTrustScoreNumeric: number,
    communityConsensusIndexNumeric: number,
  ): void => {
    const normalizedEntityIdentifierLiteral =
      typeof entityIdentifierLiteral === 'string' ? entityIdentifierLiteral.trim() : '';

    const isInputValidBoolean =
      normalizedEntityIdentifierLiteral.length > 0 &&
      Number.isFinite(weightedTrustScoreNumeric) &&
      Number.isFinite(communityConsensusIndexNumeric);

    if (!isInputValidBoolean) {
      emitReputationWarningAction(
        'IMPACT_CACHE_CONTRACT_VIOLATION',
        'Indicador de impacto inválido o no finito; escritura en caché descartada.',
        { entityIdentifierLiteral: normalizedEntityIdentifierLiteral || 'EMPTY_IDENTIFIER' },
      );
      return;
    }

    const normalizedTrustScoreNumeric = clampUnitIntervalScoreAction(weightedTrustScoreNumeric);
    const normalizedConsensusIndexNumeric = clampUnitIntervalScoreAction(
      communityConsensusIndexNumeric,
    );

    if (
      normalizedTrustScoreNumeric !== weightedTrustScoreNumeric ||
      normalizedConsensusIndexNumeric !== communityConsensusIndexNumeric
    ) {
      emitReputationWarningAction(
        'IMPACT_CACHE_SCORE_CLAMPED',
        'Indicador de impacto acotado automáticamente al rango [0, 1] para preservar persistencia.',
        { entityIdentifierLiteral: normalizedEntityIdentifierLiteral },
      );
    }

    set((state) => ({
      lastViewedIndicatorsMapping: {
        ...state.lastViewedIndicatorsMapping,
        [normalizedEntityIdentifierLiteral]: {
          weightedTrustScoreNumeric: normalizedTrustScoreNumeric,
          communityConsensusIndexNumeric: normalizedConsensusIndexNumeric,
        },
      },
    }));
  },
});
