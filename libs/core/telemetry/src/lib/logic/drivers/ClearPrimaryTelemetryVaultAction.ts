/**
 * @file libs/core/telemetry/src/lib/logic/drivers/ClearPrimaryTelemetryVaultAction.ts
 * @section Telemetry Logic - LocalStorage Purge Atom
 * @description Átomo encargado de eliminar la colección persistida en `localStorage`
 * tras la entrega confirmada hacia `/api/telemetry/ingest` o limpieza en entorno local.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GetLocalStorageSafeReference } from './internal/GetLocalStorageSafeReference';
import { PRIMARY_STORAGE_CONFIGURATION } from './internal/PrimaryStorageConfiguration';

/**
 * Elimina de `localStorage` las señales telemétricas persistidas tras confirmar su despacho.
 *
 * @returns {void}
 */
export const ClearPrimaryTelemetryVaultAction = (): void => {
  const localStorageReference = GetLocalStorageSafeReference();

  if (!localStorageReference) {
    return;
  }

  try {
    localStorageReference.removeItem(PRIMARY_STORAGE_CONFIGURATION.VAULT_KEY_LITERAL);
  } catch (_caughtHardwareError: unknown) {
    /** Silencio operativo: la limpieza de telemetría local no debe interrumpir el hilo principal. */
  }
};
