/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/OfflineReactionQueueStorage.ts
 * @section Interaction Logic - Offline Reaction Queue Persistence (Atom)
 * @description Gestiona de forma segura e isomórfica (SSR-Safe) la cola persistente en
 * `localStorage` para reacciones cívicas capturadas sin conectividad de red, garantizando
 * validación Zod en lectura y deduplicación por `interactionIdentifier` (ADR 0025).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0025.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { DetermineServerRuntime } from '@floripa-dignidade/telemetry';

import { PublicReactionSchema } from '../../schemas/PublicReaction.schema';

const OFFLINE_REACTIONS_QUEUE_STORAGE_KEY_LITERAL = 'floripa-dignidade-offline-reactions-queue';
const MAXIMUM_QUEUED_OFFLINE_REACTIONS_QUANTITY = 50;

const ProcessedReactionSnapshotSchema = PublicReactionSchema.unwrap()
  .extend({
    calculatedImpactWeightNumeric: z.number().finite().min(0.1).max(2.0),
  })
  .readonly();

/**
 * Contrato inmutable de una reacción persistida localmente para reconciliación posterior.
 */
export const QueuedOfflineReactionSchema = z
  .object({
    targetApiEndpointLiteral: z.string().trim().min(1),
    reactionSnapshot: ProcessedReactionSnapshotSchema,
    enqueuedAtTimestampISO: z.string().datetime(),
    correlationIdentifier: z.string().uuid(),
  })
  .readonly();

/**
 * Tipo inmutable de un elemento almacenado en la cola offline de reacciones.
 */
export type IQueuedOfflineReaction = z.infer<typeof QueuedOfflineReactionSchema>;

const resolveBrowserStorageSafelyAction = (): Storage | null => {
  if (DetermineServerRuntime()) {
    return null;
  }

  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const storageCandidate = (globalThis as { readonly localStorage?: Storage }).localStorage;
      const isValidStorageBoolean =
        storageCandidate !== undefined &&
        storageCandidate !== null &&
        typeof storageCandidate.getItem === 'function' &&
        typeof storageCandidate.setItem === 'function' &&
        typeof storageCandidate.removeItem === 'function';

      return isValidStorageBoolean ? storageCandidate : null;
    }
  } catch {
    return null;
  }

  return null;
};

/**
 * Lee y valida con Zod las reacciones pendientes almacenadas en `localStorage`.
 *
 * @returns {readonly IQueuedOfflineReaction[]} Lista congelada de reacciones válidas en cola.
 */
export const ReadPendingOfflineReactionsAction = (): readonly IQueuedOfflineReaction[] => {
  const storageReference = resolveBrowserStorageSafelyAction();
  if (storageReference === null) {
    return Object.freeze([]);
  }

  try {
    const rawSerializedQueueLiteral = storageReference.getItem(
      OFFLINE_REACTIONS_QUEUE_STORAGE_KEY_LITERAL,
    );
    if (!rawSerializedQueueLiteral) {
      return Object.freeze([]);
    }

    const parsedJsonPayload: unknown = JSON.parse(rawSerializedQueueLiteral);
    if (!Array.isArray(parsedJsonPayload)) {
      return Object.freeze([]);
    }

    const validEntriesCollection: IQueuedOfflineReaction[] = [];
    for (const candidateItem of parsedJsonPayload) {
      const validationResult = QueuedOfflineReactionSchema.safeParse(candidateItem);
      if (validationResult.success) {
        validEntriesCollection.push(Object.freeze(validationResult.data));
      }
    }

    return Object.freeze(validEntriesCollection);
  } catch {
    return Object.freeze([]);
  }
};

/**
 * Persiste una reacción en la cola offline local evitando duplicados y acotando capacidad.
 *
 * @param entrySnapshot - Reacción procesada junto con su endpoint destino y correlación.
 */
export const EnqueueOfflineReactionAction = (entrySnapshot: IQueuedOfflineReaction): void => {
  const storageReference = resolveBrowserStorageSafelyAction();
  if (storageReference === null) {
    return;
  }

  const validationResult = QueuedOfflineReactionSchema.safeParse(entrySnapshot);
  if (!validationResult.success) {
    return;
  }

  try {
    const existingQueueCollection = ReadPendingOfflineReactionsAction().filter(
      (queuedItem) =>
        queuedItem.reactionSnapshot.interactionIdentifier !==
        validationResult.data.reactionSnapshot.interactionIdentifier,
    );
    const updatedQueueCollection = [...existingQueueCollection, validationResult.data].slice(
      -MAXIMUM_QUEUED_OFFLINE_REACTIONS_QUANTITY,
    );

    storageReference.setItem(
      OFFLINE_REACTIONS_QUEUE_STORAGE_KEY_LITERAL,
      JSON.stringify(updatedQueueCollection),
    );
  } catch {
    return;
  }
};

/**
 * Elimina de la cola offline una reacción ya reconciliada exitosamente con la nube.
 *
 * @param interactionIdentifierLiteral - UUID de la reacción sincronizada.
 */
export const RemoveOfflineReactionAction = (interactionIdentifierLiteral: string): void => {
  const storageReference = resolveBrowserStorageSafelyAction();
  if (storageReference === null) {
    return;
  }

  try {
    const remainingEntriesCollection = ReadPendingOfflineReactionsAction().filter(
      (queuedItem) =>
        queuedItem.reactionSnapshot.interactionIdentifier !== interactionIdentifierLiteral,
    );

    if (remainingEntriesCollection.length === 0) {
      storageReference.removeItem(OFFLINE_REACTIONS_QUEUE_STORAGE_KEY_LITERAL);
      return;
    }

    storageReference.setItem(
      OFFLINE_REACTIONS_QUEUE_STORAGE_KEY_LITERAL,
      JSON.stringify(remainingEntriesCollection),
    );
  } catch {
    return;
  }
};

/**
 * Purga por completo la cola offline local de reacciones (útil para limpieza o pruebas).
 */
export const ClearOfflineReactionsQueueAction = (): void => {
  const storageReference = resolveBrowserStorageSafelyAction();
  if (storageReference === null) {
    return;
  }

  try {
    storageReference.removeItem(OFFLINE_REACTIONS_QUEUE_STORAGE_KEY_LITERAL);
  } catch {
    return;
  }
};
