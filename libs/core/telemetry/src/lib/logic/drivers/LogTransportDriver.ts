/**
 * @file libs/core/telemetry/src/lib/logic/drivers/LogTransportDriver.ts
 * @section Telemetry Drivers - Primary Log Transport Orchestrator
 * @description Orquestador central encargado de coordinar el flujo de señales telemétricas:
 * serializa estrictamente en cola FIFO el cálculo de la cadena Merkle en cliente,
 * resguarda el estado en buffer volátil y almacenamiento local, y administra el despacho
 * asimétrico (inmediato en servidor, por lote/debounce en navegador y reactivo ante 'online').
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ContentFingerprint, ITelemetrySignal } from '../../schemas/TelemetrySignal.schema';
import { DetermineServerRuntime } from '../atomic/DetermineServerRuntime';
import { AddTelemetrySignalToBuffer } from './AddTelemetrySignalToBuffer';
import { FlushTelemetryBufferSignals } from './FlushTelemetryBufferSignals';
import { GetTelemetryBufferSizeQuantity } from './GetTelemetryBufferSizeQuantity';
import { ExecuteMerkleChainCalculation } from './internal/ExecuteMerkleChainCalculation';
import { RegisterClientVisibilityFlushSensor } from './internal/RegisterClientVisibilityFlushSensor';
import type { IEventListenerOptionsBridge } from './internal/schemas/IDocumentBridge.schema';
import { SynchronizeTelemetryBufferAction } from './internal/SynchronizeTelemetryBufferAction';
import { PersistTelemetrySignalsToLocalStorage } from './PersistTelemetrySignalsToLocalStorage';

const MAXIMUM_BUFFER_CAPACITY_QUANTITY = 20;
const FLUSH_DELAY_MILLISECONDS_QUANTITY = 5000;

interface IWindowEventTargetBridge {
  readonly addEventListener?: (
    eventLiteral: string,
    callback: () => void,
    options?: IEventListenerOptionsBridge | boolean,
  ) => void;
}

interface IActiveWindowEventTargetBridge {
  readonly addEventListener: (
    eventLiteral: string,
    callback: () => void,
    options?: IEventListenerOptionsBridge | boolean,
  ) => void;
}

interface IGlobalBrowserLifecycleContext {
  readonly document?: object;
  readonly window?: IWindowEventTargetBridge;
}

let lastEventHashFingerprintValue: ContentFingerprint | undefined = undefined;
let flushTimeoutReference: ReturnType<typeof setTimeout> | null = null;
let merkleChainTailPromise: Promise<void> = Promise.resolve();

const registeredDocumentSensorsSet = new WeakSet<object>();
const registeredWindowSensorsSet = new WeakSet<object>();

const isWindowEventTargetAction = (
  windowCandidate: IWindowEventTargetBridge | undefined,
): windowCandidate is IActiveWindowEventTargetBridge =>
  windowCandidate !== undefined && typeof windowCandidate.addEventListener === 'function';

/**
 * Serializa en cola FIFO estricta las operaciones de cadena Merkle para evitar condiciones
 * de carrera sobre `lastEventHashFingerprintValue` sin recurrir a polling por `setTimeout`.
 */
const runWithMerkleChainLock = <TResult>(
  operationAction: () => Promise<TResult>,
): Promise<TResult> => {
  const scheduledExecutionPromise = merkleChainTailPromise.then(operationAction, operationAction);
  merkleChainTailPromise = scheduledExecutionPromise.then(
    () => undefined,
    () => undefined,
  );
  return scheduledExecutionPromise;
};

/**
 * Calcula secuencialmente los eslabones de la cadena Merkle en el cliente para garantizar no-repudio.
 *
 * @param signalSnapshot - Señal purificada validada por `TelemetrySignalSchema`.
 * @returns {Promise<ITelemetrySignal>} Señal enriquecida con huella digital actual y precedente.
 */
const enrichSignalWithMerkleChainAction = (
  signalSnapshot: ITelemetrySignal,
): Promise<ITelemetrySignal> =>
  runWithMerkleChainLock(async (): Promise<ITelemetrySignal> => {
    try {
      const { currentHash } = await ExecuteMerkleChainCalculation(
        signalSnapshot,
        lastEventHashFingerprintValue,
      );

      const enrichedSignalSnapshot: ITelemetrySignal = {
        ...signalSnapshot,
        contentHashFingerprint: currentHash,
        ...(lastEventHashFingerprintValue !== undefined && {
          previousEventHashFingerprint: lastEventHashFingerprintValue,
        }),
      };

      lastEventHashFingerprintValue = currentHash;
      return enrichedSignalSnapshot;
    } catch (caughtMerkleError: unknown) {
      console.error('[SRE_WARNING]: Fallo en la generación de cadena Merkle.', caughtMerkleError);
      return signalSnapshot;
    }
  });

const registerDocumentVisibilitySensorAction = (documentReference: object | undefined): void => {
  if (documentReference === undefined || registeredDocumentSensorsSet.has(documentReference)) {
    return;
  }

  registeredDocumentSensorsSet.add(documentReference);
  RegisterClientVisibilityFlushSensor(() => {
    void SynchronizeTelemetryBufferAction();
  });
};

const registerWindowOnlineSensorAction = (
  windowReference: IWindowEventTargetBridge | undefined,
): void => {
  if (
    !isWindowEventTargetAction(windowReference) ||
    registeredWindowSensorsSet.has(windowReference)
  ) {
    return;
  }

  registeredWindowSensorsSet.add(windowReference);
  windowReference.addEventListener(
    'online',
    () => {
      void SynchronizeTelemetryBufferAction();
    },
    { passive: true },
  );
};

/**
 * Registra de forma perezosa e idempotente los sensores de visibilidad y reconexión en navegador,
 * evitando efectos secundarios al importar el módulo y sin depender de tipos globales DOM.
 */
const ensureBrowserLifecycleSensorsRegisteredAction = (): void => {
  const globalContextReference = globalThis as unknown as IGlobalBrowserLifecycleContext;
  registerDocumentVisibilitySensorAction(globalContextReference.document);
  registerWindowOnlineSensorAction(globalContextReference.window);
};

/**
 * Programa el vaciado diferido del buffer de cliente o fuerza el despacho ante saturación de lote.
 */
const scheduleTelemetryFlushAction = (): void => {
  const currentBufferSizeQuantity = GetTelemetryBufferSizeQuantity();

  if (currentBufferSizeQuantity >= MAXIMUM_BUFFER_CAPACITY_QUANTITY) {
    if (flushTimeoutReference !== null) {
      clearTimeout(flushTimeoutReference);
      flushTimeoutReference = null;
    }
    void SynchronizeTelemetryBufferAction();
    return;
  }

  if (flushTimeoutReference === null) {
    flushTimeoutReference = setTimeout(() => {
      flushTimeoutReference = null;
      void SynchronizeTelemetryBufferAction();
    }, FLUSH_DELAY_MILLISECONDS_QUANTITY);
  }
};

/**
 * Punto de entrada universal para el transporte y sincronización de señales telemétricas.
 *
 * @param validatedTelemetrySignalSnapshot - Señal validada por `TelemetrySignalSchema`.
 * @returns {Promise<void>} Operación asíncrona de tipo Fire-and-Forget.
 */
export const QueueTelemetrySignalForTransportAction = async (
  validatedTelemetrySignalSnapshot: ITelemetrySignal,
): Promise<void> => {
  const isServerRuntimeBoolean = DetermineServerRuntime();

  if (!isServerRuntimeBoolean) {
    ensureBrowserLifecycleSensorsRegisteredAction();
  }

  const forensicTelemetrySignalSnapshot = isServerRuntimeBoolean
    ? validatedTelemetrySignalSnapshot
    : await enrichSignalWithMerkleChainAction(validatedTelemetrySignalSnapshot);

  AddTelemetrySignalToBuffer(forensicTelemetrySignalSnapshot);

  if (!isServerRuntimeBoolean) {
    PersistTelemetrySignalsToLocalStorage([forensicTelemetrySignalSnapshot]);
    scheduleTelemetryFlushAction();
    return;
  }

  void SynchronizeTelemetryBufferAction();
};

/**
 * Reinicia el estado interno de transporte, temporizadores y buffer en memoria (uso en pruebas aisladas).
 *
 * @returns {void}
 */
export const ResetTelemetryTransportStateAction = (): void => {
  if (flushTimeoutReference !== null) {
    clearTimeout(flushTimeoutReference);
    flushTimeoutReference = null;
  }

  lastEventHashFingerprintValue = undefined;
  merkleChainTailPromise = Promise.resolve();
  FlushTelemetryBufferSignals();
};
