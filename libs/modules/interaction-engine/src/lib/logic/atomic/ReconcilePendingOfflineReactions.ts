/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/ReconcilePendingOfflineReactions.ts
 * @section Interaction Logic - Offline Reaction Reconciler (Atom)
 * @description Drena y reenvía hacia su endpoint destino las reacciones cívicas persistidas en
 * modo offline al restablecerse la conectividad de red, coalesciendo ejecuciones concurrentes
 * e invocando el callback de estado (`MarkSuccessfulSyncAction`) tras cada entrega exitosa.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0025.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ResolveInteractionDictionary } from '../../i18n/ResolveInteractionDictionary';
import {
  ReadPendingOfflineReactionsAction,
  RemoveOfflineReactionAction,
} from './OfflineReactionQueueStorage';
import { TransmitPublicReactionToCloud } from './TransmitPublicReactionToCloud';

const RECONCILER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'OFFLINE_REACTION_RECONCILER',
);
const RECONCILIATION_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OFFLINE_REACTION_RECONCILED',
);
const RECONCILIATION_FAILED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OFFLINE_REACTION_RECONCILIATION_DEFERRED',
);

let activeOfflineReconciliationPromise: Promise<IOfflineReconciliationSummary> | null = null;

/**
 * Opciones configurables para la reconciliación de la cola offline de reacciones.
 */
export interface IReconcileOfflineReactionsOptions {
  readonly onItemReconciledAction?: () => void;
  readonly localeIdentifier?: string;
  readonly correlationIdentifier?: string;
}

/**
 * Resumen cuantitativo inmutable de la jornada de reconciliación offline.
 */
export interface IOfflineReconciliationSummary {
  readonly reconciledCountQuantity: number;
  readonly failedCountQuantity: number;
  readonly remainingCountQuantity: number;
}

const executeOfflineReconciliationPassAction = async (
  optionsSnapshot: IReconcileOfflineReactionsOptions,
): Promise<IOfflineReconciliationSummary> => {
  const pendingEntriesCollection = ReadPendingOfflineReactionsAction();
  if (pendingEntriesCollection.length === 0) {
    return Object.freeze({
      reconciledCountQuantity: 0,
      failedCountQuantity: 0,
      remainingCountQuantity: 0,
    });
  }

  const correlationIdentifier = ResolveCorrelationIdentifier(optionsSnapshot.correlationIdentifier);
  const dictionarySnapshot = ResolveInteractionDictionary(optionsSnapshot.localeIdentifier);
  let reconciledCountQuantity = 0;
  let failedCountQuantity = 0;

  for (const pendingEntry of pendingEntriesCollection) {
    try {
      await TransmitPublicReactionToCloud(
        pendingEntry.targetApiEndpointLiteral,
        pendingEntry.reactionSnapshot,
        pendingEntry.correlationIdentifier,
      );

      RemoveOfflineReactionAction(pendingEntry.reactionSnapshot.interactionIdentifier);
      optionsSnapshot.onItemReconciledAction?.();
      reconciledCountQuantity += 1;

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: RECONCILER_MODULE_IDENTIFIER,
        operationCodeLiteral: RECONCILIATION_SUCCESS_OPERATION_CODE,
        correlationIdentifier: pendingEntry.correlationIdentifier,
        messageContentLiteral: dictionarySnapshot.logs.REACTION_RECEIVED,
        semanticIntentTag: 'OFFLINE_QUEUE_RECONCILED',
        contextMetadataSnapshot: Object.freeze({
          interactionIdentifier: pendingEntry.reactionSnapshot.interactionIdentifier,
          targetEntityIdentifier: pendingEntry.reactionSnapshot.targetEntityIdentifier,
        }),
      });
    } catch {
      failedCountQuantity += 1;
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'WARNING',
        moduleIdentifierLiteral: RECONCILER_MODULE_IDENTIFIER,
        operationCodeLiteral: RECONCILIATION_FAILED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: dictionarySnapshot.errors.CLOUD_TRANSMISSION_FAILED,
        semanticIntentTag: 'OFFLINE_QUEUE_RETRY_PENDING',
        contextMetadataSnapshot: Object.freeze({
          interactionIdentifier: pendingEntry.reactionSnapshot.interactionIdentifier,
        }),
      });
    }
  }

  return Object.freeze({
    reconciledCountQuantity,
    failedCountQuantity,
    remainingCountQuantity: ReadPendingOfflineReactionsAction().length,
  });
};

/**
 * Intenta sincronizar todas las reacciones pendientes persistidas en almacenamiento local.
 *
 * @param optionsSnapshot - Callback opcional de sincronización y contexto lingüístico.
 * @returns {Promise<IOfflineReconciliationSummary>} Métricas congeladas de reconciliación.
 */
export const ReconcilePendingOfflineReactions = async (
  optionsSnapshot: IReconcileOfflineReactionsOptions = {},
): Promise<IOfflineReconciliationSummary> => {
  if (activeOfflineReconciliationPromise !== null) {
    return await activeOfflineReconciliationPromise;
  }

  activeOfflineReconciliationPromise = executeOfflineReconciliationPassAction(optionsSnapshot);

  try {
    return await activeOfflineReconciliationPromise;
  } finally {
    activeOfflineReconciliationPromise = null;
  }
};
