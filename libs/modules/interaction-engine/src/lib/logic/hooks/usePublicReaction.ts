'use client';

/**
 * @file libs/modules/interaction-engine/src/lib/logic/hooks/usePublicReaction.ts
 * @section Interaction Logic - Public Reaction Connector (Hook)
 * @description Hook cliente de Optimistic UI para reacciones cívicas: normaliza el peso al
 * intervalo `[0, 1]` antes de cachear en `IGlobalInfrastructureStore`, persiste y reconcilia
 * reacciones offline al recuperar conectividad, y ejecuta rollback visual determinista ante error.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { IUserIdentity } from '@floripa-dignidade/contracts';
import {
  type IGlobalInfrastructureStore,
  useGlobalStateStore,
} from '@floripa-dignidade/shared-state-store';
import { GenerateCorrelationIdentifier } from '@floripa-dignidade/telemetry';

import { CalculateOptimisticConsensus } from '../atomic/CalculateOptimisticConsensus';
import { ExecutePublicReactionFlow } from '../atomic/ExecutePublicReactionFlow';
import {
  type IOfflineReconciliationSummary,
  ReconcilePendingOfflineReactions,
} from '../atomic/ReconcilePendingOfflineReactions';
import {
  emitReactionCommittedTelemetryAction,
  emitReactionRollbackTelemetryAction,
  NormalizeOptimisticImpactScore,
} from './usePublicReactionHelpers';

/**
 * Opciones contextuales para parametrización territorial e idiomática del hook.
 */
export interface IUsePublicReactionOptions {
  readonly territorialContextLiteral?: string | undefined;
  readonly localeIdentifier?: string | undefined;
}

/**
 * Contrato inmutable de retorno para componentes consumidores de `usePublicReaction`.
 */
export interface IUsePublicReactionResult {
  readonly isExecutingBoolean: boolean;
  readonly optimisticPolarityNumeric: number;
  readonly submitReactionAction: (
    interactionPolarityNumeric: number,
    semanticEmoticonIntentionLiteral?: string,
  ) => Promise<void>;
  readonly reconcileOfflineQueueAction: () => Promise<IOfflineReconciliationSummary>;
}

/**
 * Hook reactivo para gestión de reacciones cívicas con UI optimista y resiliencia offline.
 *
 * @param targetEntityIdentifier - UUID v4 de la entidad evaluada.
 * @param targetApiEndpointUniformResourceLocatorLiteral - Ruta relativa `/api/...` o URL HTTPS.
 * @param activeCitizenIdentitySnapshot - Perfil ciudadano opcional (`IUserIdentity`).
 * @param optionsSnapshot - Contexto territorial y locale BCP 47 opcionales.
 * @returns {IUsePublicReactionResult} Estado optimista y acciones de envío/reconciliación.
 */
export const usePublicReaction = (
  targetEntityIdentifier: string,
  targetApiEndpointUniformResourceLocatorLiteral: string,
  activeCitizenIdentitySnapshot?: IUserIdentity,
  optionsSnapshot?: IUsePublicReactionOptions,
): IUsePublicReactionResult => {
  const isNetworkOnlineBoolean = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.isNetworkOnlineBoolean,
  );
  const IncrementPendingQueueAction = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.IncrementPendingQueueAction,
  );
  const MarkSuccessfulSyncAction = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.MarkSuccessfulSyncAction,
  );
  const CacheImpactIndicatorAction = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.CacheImpactIndicatorAction,
  );

  const [isExecutingBoolean, setIsExecutingBoolean] = useState(false);
  const [optimisticPolarityNumeric, setOptimisticPolarityNumeric] = useState(0);
  const latestPolarityReference = useRef(0);

  const territorialContextLiteral = optionsSnapshot?.territorialContextLiteral;
  const localeIdentifier = optionsSnapshot?.localeIdentifier;

  const reconcileOfflineQueueAction = useCallback(
    async (): Promise<IOfflineReconciliationSummary> =>
      await ReconcilePendingOfflineReactions({
        onItemReconciledAction: MarkSuccessfulSyncAction,
        ...(localeIdentifier !== undefined && { localeIdentifier }),
      }),
    [MarkSuccessfulSyncAction, localeIdentifier],
  );

  useEffect(() => {
    if (isNetworkOnlineBoolean) {
      void reconcileOfflineQueueAction();
    }
  }, [isNetworkOnlineBoolean, reconcileOfflineQueueAction]);

  const submitReactionAction = useCallback(
    async (
      interactionPolarityNumeric: number,
      semanticEmoticonIntentionLiteral?: string,
    ): Promise<void> => {
      const previousPolarityNumeric = latestPolarityReference.current;
      const correlationIdentifier = GenerateCorrelationIdentifier();

      latestPolarityReference.current = interactionPolarityNumeric;
      setOptimisticPolarityNumeric(interactionPolarityNumeric);
      setIsExecutingBoolean(true);

      try {
        const { calculatedImpactWeightNumeric } = await ExecutePublicReactionFlow({
          targetEntityIdentifier,
          polarityNumeric: interactionPolarityNumeric,
          targetApiEndpointLiteral: targetApiEndpointUniformResourceLocatorLiteral,
          isNetworkOnlineBoolean,
          IncrementPendingQueueAction,
          correlationIdentifier,
          ...(activeCitizenIdentitySnapshot !== undefined && { activeCitizenIdentitySnapshot }),
          ...(semanticEmoticonIntentionLiteral !== undefined && {
            emoticonIntentionLiteral: semanticEmoticonIntentionLiteral,
          }),
          ...(territorialContextLiteral !== undefined && { territorialContextLiteral }),
          ...(localeIdentifier !== undefined && { localeIdentifier }),
        });

        const normalizedTrustScoreNumeric = NormalizeOptimisticImpactScore(
          calculatedImpactWeightNumeric,
        );
        const projectedConsensusIndexNumeric = CalculateOptimisticConsensus(
          interactionPolarityNumeric,
        );

        CacheImpactIndicatorAction(
          targetEntityIdentifier,
          normalizedTrustScoreNumeric,
          projectedConsensusIndexNumeric,
        );

        emitReactionCommittedTelemetryAction(
          correlationIdentifier,
          targetEntityIdentifier,
          interactionPolarityNumeric,
          normalizedTrustScoreNumeric,
          projectedConsensusIndexNumeric,
          localeIdentifier,
        );
      } catch (caughtError: unknown) {
        latestPolarityReference.current = previousPolarityNumeric;
        setOptimisticPolarityNumeric(previousPolarityNumeric);

        const errorDescriptionLiteral =
          caughtError instanceof Error ? caughtError.message : String(caughtError);

        emitReactionRollbackTelemetryAction(
          correlationIdentifier,
          targetEntityIdentifier,
          errorDescriptionLiteral,
          localeIdentifier,
        );
      } finally {
        setIsExecutingBoolean(false);
      }
    },
    [
      targetEntityIdentifier,
      targetApiEndpointUniformResourceLocatorLiteral,
      isNetworkOnlineBoolean,
      activeCitizenIdentitySnapshot,
      territorialContextLiteral,
      localeIdentifier,
      IncrementPendingQueueAction,
      CacheImpactIndicatorAction,
    ],
  );

  return useMemo(
    () => ({
      isExecutingBoolean,
      optimisticPolarityNumeric,
      submitReactionAction,
      reconcileOfflineQueueAction,
    }),
    [
      isExecutingBoolean,
      optimisticPolarityNumeric,
      submitReactionAction,
      reconcileOfflineQueueAction,
    ],
  );
};
