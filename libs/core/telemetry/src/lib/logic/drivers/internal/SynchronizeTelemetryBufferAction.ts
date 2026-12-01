/**
 * @file libs/core/telemetry/src/lib/logic/drivers/internal/SynchronizeTelemetryBufferAction.ts
 * @section Telemetry Logic - Cloud Synchronization Atom
 * @description Coordina la sincronización asimétrica entre el buffer volátil, el
 * almacenamiento local del navegador y la nube: en servidor persiste vía
 * `TransmitTelemetrySignalsToCloud`; en navegador recupera señales de `localStorage`,
 * deduplica, despacha vía `TransmitClientTelemetryBatch` hacia `/api/telemetry/ingest`
 * y limpia el almacenamiento local únicamente tras confirmación HTTP.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ITelemetrySignal } from '../../../schemas/TelemetrySignal.schema';
import { DetermineDevelopmentEnvironment } from '../../atomic/DetermineDevelopmentEnvironment';
import { DetermineServerRuntime } from '../../atomic/DetermineServerRuntime';
import { ClearPrimaryTelemetryVaultAction } from '../ClearPrimaryTelemetryVaultAction';
import { ExtractTelemetryInfrastructureConfiguration } from '../ExtractTelemetryInfrastructureConfiguration';
import { FlushTelemetryBufferSignals } from '../FlushTelemetryBufferSignals';
import { RetrieveTelemetryBatchFromLocalStorage } from '../RetrieveTelemetryBatchFromLocalStorage';
import { TransmitClientTelemetryBatch } from '../TransmitClientTelemetryBatch';
import { TransmitTelemetrySignalsToCloud } from '../TransmitTelemetrySignalsToCloud';

interface IGlobalTestEnvironmentContext {
  readonly process?: {
    readonly env?: Readonly<Record<string, string | undefined>>;
  };
}

let isSynchronizationActiveBoolean = false;

const isTestRuntimeEnvironment = (): boolean => {
  const globalContextReference = globalThis as unknown as IGlobalTestEnvironmentContext;
  return globalContextReference.process?.env?.['NODE_ENV']?.trim().toLowerCase() === 'test';
};

const deduplicateTelemetrySignals = (
  persistedSignalsCollection: readonly ITelemetrySignal[],
  bufferedSignalsCollection: readonly ITelemetrySignal[],
): ITelemetrySignal[] => {
  const deduplicatedSignalsMap = new Map<string, ITelemetrySignal>();

  for (const signalSnapshot of [...persistedSignalsCollection, ...bufferedSignalsCollection]) {
    const deduplicationKeyLiteral = [
      signalSnapshot.correlationIdentifier,
      signalSnapshot.occurrenceTimestampISO,
      signalSnapshot.moduleIdentifierLiteral,
      signalSnapshot.operationCodeLiteral,
      signalSnapshot.contentHashFingerprint ?? '',
    ].join('::');

    deduplicatedSignalsMap.set(deduplicationKeyLiteral, signalSnapshot);
  }

  return Array.from(deduplicatedSignalsMap.values());
};

const synchronizeClientBrowserSignalsAction = async (
  bufferedSignalsCollection: readonly ITelemetrySignal[],
): Promise<void> => {
  const persistedSignalsCollection = RetrieveTelemetryBatchFromLocalStorage();
  const consolidatedSignalsCollection = deduplicateTelemetrySignals(
    persistedSignalsCollection,
    bufferedSignalsCollection,
  );

  if (consolidatedSignalsCollection.length === 0) {
    return;
  }

  const isDeliveredSuccessfullyBoolean = await TransmitClientTelemetryBatch(
    consolidatedSignalsCollection,
  );

  if (isDeliveredSuccessfullyBoolean) {
    ClearPrimaryTelemetryVaultAction();
  }
};

const synchronizeServerSignalsAction = async (
  bufferedSignalsCollection: ITelemetrySignal[],
): Promise<void> => {
  const { cloudStorageUniformResourceLocatorLiteral, cloudStorageAccessSecurityKeySecret } =
    ExtractTelemetryInfrastructureConfiguration();

  if (cloudStorageUniformResourceLocatorLiteral && cloudStorageAccessSecurityKeySecret) {
    await TransmitTelemetrySignalsToCloud(
      bufferedSignalsCollection,
      cloudStorageUniformResourceLocatorLiteral,
      cloudStorageAccessSecurityKeySecret,
    );
  }
};

const hasPendingSignalsToSynchronizeAction = (
  bufferedSignalsCollection: readonly ITelemetrySignal[],
  isServerRuntimeBoolean: boolean,
): boolean => {
  if (bufferedSignalsCollection.length > 0) {
    return true;
  }

  return !isServerRuntimeBoolean && RetrieveTelemetryBatchFromLocalStorage().length > 0;
};

const dispatchBufferedSignalsByRuntimeAction = async (
  bufferedSignalsCollection: ITelemetrySignal[],
  isServerRuntimeBoolean: boolean,
): Promise<void> => {
  if (DetermineDevelopmentEnvironment()) {
    for (const signalSnapshot of bufferedSignalsCollection) {
      console.warn(`[TELEMETRY_FORENSIC]: ${signalSnapshot.operationCodeLiteral}`, signalSnapshot);
    }
    if (!isServerRuntimeBoolean) {
      ClearPrimaryTelemetryVaultAction();
    }
    return;
  }

  if (isTestRuntimeEnvironment()) {
    return;
  }

  if (isServerRuntimeBoolean) {
    await synchronizeServerSignalsAction(bufferedSignalsCollection);
    return;
  }

  await synchronizeClientBrowserSignalsAction(bufferedSignalsCollection);
};

/**
 * Orquesta la sincronización física del buffer telemétrico según entorno y runtime activo.
 *
 * @returns {Promise<void>} Resuelve tras completar la emisión local o el despacho remoto.
 */
export const SynchronizeTelemetryBufferAction = async (): Promise<void> => {
  if (isSynchronizationActiveBoolean) {
    return;
  }

  const isServerRuntimeBoolean = DetermineServerRuntime();
  const bufferedSignalsCollection = FlushTelemetryBufferSignals();

  if (!hasPendingSignalsToSynchronizeAction(bufferedSignalsCollection, isServerRuntimeBoolean)) {
    return;
  }

  isSynchronizationActiveBoolean = true;

  try {
    await dispatchBufferedSignalsByRuntimeAction(bufferedSignalsCollection, isServerRuntimeBoolean);
  } finally {
    isSynchronizationActiveBoolean = false;
  }
};
