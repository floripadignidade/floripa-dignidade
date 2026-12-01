/**
 * @file libs/core/telemetry/src/lib/logic/drivers/RetrieveTelemetryBatchFromLocalStorage.ts
 * @section Telemetry Logic - LocalStorage Retrieval Atom
 * @description Átomo encargado de recuperar y validar contra `TelemetrySignalSchema`
 * las señales telemétricas persistidas temporalmente en `localStorage` del navegador.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type ITelemetrySignal, TelemetrySignalSchema } from '../../schemas/TelemetrySignal.schema';
import { GetLocalStorageSafeReference } from './internal/GetLocalStorageSafeReference';
import { PRIMARY_STORAGE_CONFIGURATION } from './internal/PrimaryStorageConfiguration';

const parseValidatedTelemetrySignalsAction = (rawVaultDataLiteral: string): ITelemetrySignal[] => {
  const parsedCollection: unknown = JSON.parse(rawVaultDataLiteral);

  if (!Array.isArray(parsedCollection)) {
    return [];
  }

  const validatedSignalsCollection: ITelemetrySignal[] = [];

  for (const candidateSignalSnapshot of parsedCollection) {
    const validationResult = TelemetrySignalSchema.safeParse(candidateSignalSnapshot);
    if (validationResult.success) {
      validatedSignalsCollection.push(validationResult.data);
    }
  }

  return validatedSignalsCollection;
};

/**
 * Recupera y valida todas las señales pendientes almacenadas en `localStorage`.
 *
 * @returns {ITelemetrySignal[]} Colección de señales certificadas por `TelemetrySignalSchema`.
 */
export const RetrieveTelemetryBatchFromLocalStorage = (): ITelemetrySignal[] => {
  const localStorageReference = GetLocalStorageSafeReference();

  if (!localStorageReference) {
    return [];
  }

  try {
    const rawVaultDataLiteral = localStorageReference.getItem(
      PRIMARY_STORAGE_CONFIGURATION.VAULT_KEY_LITERAL,
    );

    if (!rawVaultDataLiteral) {
      return [];
    }

    return parseValidatedTelemetrySignalsAction(rawVaultDataLiteral);
  } catch (_caughtParseError: unknown) {
    return [];
  }
};
