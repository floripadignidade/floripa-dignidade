/**
 * @file libs/modules/messaging-engine/src/lib/logic/atomic/IdentifyHardwarePlatform.ts
 * @section Messaging Logic - Hardware Sensor Atom
 * @description Clasificador isomórfico y puro de plataforma física a partir del `User-Agent`
 * del navegador, protegiendo entornos SSR y Node.js mediante acceso seguro por `globalThis`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TDevicePlatform } from '../../schemas/UserPresence.schema';

const MOBILE_SIGNAL_ENGINE = /iPhone|iPad|iPod|Android/i;
const APPLE_HARDWARE_ENGINE = /iPhone|iPad|iPod/i;

interface INavigatorGlobalBridge {
  readonly window?: unknown;
  readonly navigator?: { readonly userAgent?: string };
}

/**
 * Analiza el entorno de ejecución para clasificar la plataforma física del cliente.
 *
 * @returns {TDevicePlatform} Identificador técnico compatible con `DevicePlatformSchema`.
 */
export const IdentifyHardwarePlatform = (): TDevicePlatform => {
  const runtimeBridge = globalThis as INavigatorGlobalBridge;
  if (runtimeBridge.window === undefined || runtimeBridge.navigator === undefined) {
    return 'WEB_DESKTOP';
  }

  const userAgentLiteral =
    typeof runtimeBridge.navigator.userAgent === 'string' ? runtimeBridge.navigator.userAgent : '';

  const isMobileDetectedBoolean = MOBILE_SIGNAL_ENGINE.test(userAgentLiteral);
  if (!isMobileDetectedBoolean) {
    return 'WEB_DESKTOP';
  }

  const isAppleHardwareDetectedBoolean = APPLE_HARDWARE_ENGINE.test(userAgentLiteral);
  return isAppleHardwareDetectedBoolean ? 'PWA_MOBILE_APPLE' : 'PWA_MOBILE_ANDROID';
};
