/**
 * @file libs/core/telemetry/src/lib/logic/drivers/internal/GetLocalStorageSafeReference.ts
 * @section Telemetry Logic - LocalStorage Safe Reference
 * @description Proporciona un acceso seguro e isomórfico a `localStorage` en el
 * navegador mediante un puente estructural tipado sobre `globalThis`, evitando
 * dependencias globales de DOM en consumidores `platform:node` y protegiendo
 * entornos SSR/Edge mediante `DetermineServerRuntime()`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Portabilidad y Robustez).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DetermineServerRuntime } from '../../atomic/DetermineServerRuntime';

/**
 * @interface IStorageHardwareBridge
 * @description Contrato estructural para el almacenamiento local del navegador sin
 * requerir tipos globales de DOM en paquetes de servidor.
 */
interface IStorageHardwareBridge {
  readonly getItem: (keyLiteral: string) => string | null;
  readonly setItem: (keyLiteral: string, valueLiteral: string) => void;
  readonly removeItem: (keyLiteral: string) => void;
  readonly clear: () => void;
  readonly length: number;
}

/**
 * @interface IGlobalEnvironmentContext
 * @description Puente tipado sobre `globalThis` para lectura segura de `localStorage`.
 */
interface IGlobalEnvironmentContext {
  readonly localStorage?: IStorageHardwareBridge;
}

const isValidStorageBridgeAction = (
  storageCandidate: IStorageHardwareBridge | undefined,
): storageCandidate is IStorageHardwareBridge =>
  storageCandidate !== undefined &&
  typeof storageCandidate.getItem === 'function' &&
  typeof storageCandidate.setItem === 'function' &&
  typeof storageCandidate.removeItem === 'function';

/**
 * Recupera una referencia segura a `localStorage` únicamente en navegador activo,
 * conteniendo errores de seguridad (`SecurityError`) y evitando accesos en SSR/Edge.
 *
 * @returns {IStorageHardwareBridge | null} Instancia física de `localStorage` o `null`.
 */
export const GetLocalStorageSafeReference = (): IStorageHardwareBridge | null => {
  if (DetermineServerRuntime()) {
    return null;
  }

  try {
    if (!('localStorage' in globalThis)) {
      return null;
    }

    const globalContextReference = globalThis as unknown as IGlobalEnvironmentContext;
    const storageCandidate = globalContextReference.localStorage;

    if (!isValidStorageBridgeAction(storageCandidate)) {
      return null;
    }

    return storageCandidate;
  } catch (_caughtStorageAccessError: unknown) {
    return null;
  }
};
