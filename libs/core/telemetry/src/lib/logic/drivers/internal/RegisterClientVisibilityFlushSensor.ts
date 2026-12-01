/**
 * @file libs/core/telemetry/src/lib/logic/drivers/internal/RegisterClientVisibilityFlushSensor.ts
 * @section Telemetry Logic - Client Visibility Flush Sensor
 * @description Registra un listener pasivo de `visibilitychange` en el navegador para
 * sincronizar el buffer telemétrico cuando el documento pasa a estado `hidden`,
 * previniendo pérdida de señales pendientes al cambiar de pestaña o minimizar.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { IdentifyBrowserHardwareCapabilities } from './IdentifyBrowserHardwareCapabilities';
import type { IDocumentHardwareBridge } from './schemas/IDocumentBridge.schema';

/**
 * @interface IGlobalBrowserContext
 * @description Puente tipado sobre `globalThis` para acceder a `document` sin acoplar DOM global.
 */
interface IGlobalBrowserContext {
  readonly document?: IDocumentHardwareBridge;
}

/**
 * Vincula la acción de vaciado del buffer al evento `visibilitychange` cuando la vista se oculta.
 *
 * @param onVisibilityHiddenFlushAction - Acción de sincronización a ejecutar al ocultarse la pestaña.
 * @returns {void}
 */
export const RegisterClientVisibilityFlushSensor = (
  onVisibilityHiddenFlushAction: () => void,
): void => {
  if (!IdentifyBrowserHardwareCapabilities()) {
    return;
  }

  const { document: browserDocumentReference } = globalThis as unknown as IGlobalBrowserContext;

  if (typeof browserDocumentReference?.addEventListener !== 'function') {
    return;
  }

  browserDocumentReference.addEventListener(
    'visibilitychange',
    () => {
      if (browserDocumentReference.visibilityState === 'hidden') {
        onVisibilityHiddenFlushAction();
      }
    },
    { passive: true },
  );
};
