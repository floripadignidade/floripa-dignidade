/**
 * @file libs/core/telemetry/src/lib/logic/atomic/DetermineServerRuntime.ts
 * @section Telemetry Logic - Runtime Environment Detector
 * @description Átomo encargado de identificar de forma isomórfica si la ejecución
 * ocurre en entorno servidor (Node.js / Edge Runtime) o en entorno navegador
 * (hilo principal `window` o hilo secundario Web Worker `WorkerGlobalScope`),
 * evitando referencias globales sin puente tipado para consumidores `platform:node`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @interface IRuntimeGlobalBridge
 * @description Puente tipado sobre `globalThis` para detectar contextos de navegador
 * sin acoplar tipos DOM o WebWorker en paquetes `platform:node`.
 */
interface IRuntimeGlobalBridge {
  readonly window?: unknown;
  readonly WorkerGlobalScope?: unknown;
}

/**
 * Evalúa el contexto global para determinar si la ejecución ocurre en servidor.
 * Retorna `false` tanto en el hilo principal del navegador (`window`) como dentro
 * de un Web Worker de cliente (`WorkerGlobalScope`).
 *
 * @returns {boolean} Verdadero si el entorno es Servidor (Node.js / Edge Runtime).
 */
export const DetermineServerRuntime = (): boolean => {
  if (typeof globalThis === 'undefined') {
    return true;
  }

  const runtimeContextBridge = globalThis as unknown as IRuntimeGlobalBridge;

  const isBrowserMainThreadBoolean =
    'window' in globalThis && runtimeContextBridge.window !== undefined;

  const isBrowserWebWorkerBoolean =
    'WorkerGlobalScope' in globalThis && runtimeContextBridge.WorkerGlobalScope !== undefined;

  return !isBrowserMainThreadBoolean && !isBrowserWebWorkerBoolean;
};
