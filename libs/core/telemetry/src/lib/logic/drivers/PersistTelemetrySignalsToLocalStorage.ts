/**
 * @file libs/core/telemetry/src/lib/logic/drivers/PersistTelemetrySignalsToLocalStorage.ts
 * @section Telemetry Logic - LocalStorage Persistence Atom
 * @description Átomo encargado de persistir señales telemétricas en `localStorage`
 * aplicando validación estructural de registros previos, poda inteligente por
 * severidad (`PruneTelemetryCacheStrategy`) y salvaguarda de cuota máxima de 5 MiB.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type ITelemetrySignal, TelemetrySignalSchema } from '../../schemas/TelemetrySignal.schema';
import { GetLocalStorageSafeReference } from './internal/GetLocalStorageSafeReference';
import { PRIMARY_STORAGE_CONFIGURATION } from './internal/PrimaryStorageConfiguration';
import { PruneTelemetryCacheStrategy } from './PruneTelemetryCacheStrategy';

/**
 * Lee y valida contra `TelemetrySignalSchema` las señales previamente almacenadas en `localStorage`.
 */
const readExistingVaultSignalsAction = (rawVaultDataLiteral: string | null): ITelemetrySignal[] => {
  if (!rawVaultDataLiteral) {
    return [];
  }

  const parsedVaultData: unknown = JSON.parse(rawVaultDataLiteral);

  if (!Array.isArray(parsedVaultData)) {
    return [];
  }

  const validatedSignalsCollection: ITelemetrySignal[] = [];

  for (const candidateSignalSnapshot of parsedVaultData) {
    const validationResult = TelemetrySignalSchema.safeParse(candidateSignalSnapshot);
    if (validationResult.success) {
      validatedSignalsCollection.push(validationResult.data);
    }
  }

  return validatedSignalsCollection;
};

/**
 * Garantiza que la representación serializada no exceda `MAXIMUM_BYTE_CAPACITY_QUANTITY` (5 MiB).
 */
const enforceByteCapacityQuotaAction = (
  prioritizedSignalsCollection: readonly ITelemetrySignal[],
): string => {
  const initialSerializedLiteral = JSON.stringify(prioritizedSignalsCollection);

  if (
    initialSerializedLiteral.length <= PRIMARY_STORAGE_CONFIGURATION.MAXIMUM_BYTE_CAPACITY_QUANTITY
  ) {
    return initialSerializedLiteral;
  }

  let boundedSignalsCollection = prioritizedSignalsCollection.slice(
    -PRIMARY_STORAGE_CONFIGURATION.PRUNING_RETENTION_QUANTITY,
  );
  let boundedSerializedLiteral = JSON.stringify(boundedSignalsCollection);

  while (
    boundedSignalsCollection.length > 0 &&
    boundedSerializedLiteral.length > PRIMARY_STORAGE_CONFIGURATION.MAXIMUM_BYTE_CAPACITY_QUANTITY
  ) {
    boundedSignalsCollection = boundedSignalsCollection.slice(1);
    boundedSerializedLiteral = JSON.stringify(boundedSignalsCollection);
  }

  return boundedSerializedLiteral;
};

/**
 * Guarda una colección de señales en `localStorage` del navegador.
 * Realiza lectura validada, fusión, poda por severidad y protección de cuota sin bloquear la UI.
 *
 * @param telemetrySignalsCollection - Lote de señales para salvaguardar.
 * @returns {void}
 */
export const PersistTelemetrySignalsToLocalStorage = (
  telemetrySignalsCollection: ITelemetrySignal[],
): void => {
  if (telemetrySignalsCollection.length === 0) {
    return;
  }

  const localStorageReference = GetLocalStorageSafeReference();

  if (!localStorageReference) {
    return;
  }

  try {
    const existingVaultDataLiteral = localStorageReference.getItem(
      PRIMARY_STORAGE_CONFIGURATION.VAULT_KEY_LITERAL,
    );
    const existingSignalsCollection = readExistingVaultSignalsAction(existingVaultDataLiteral);
    const mergedSignalsCollection = [...existingSignalsCollection, ...telemetrySignalsCollection];
    const prioritizedSignalsCollection = PruneTelemetryCacheStrategy(mergedSignalsCollection);
    const serializedDataLiteral = enforceByteCapacityQuotaAction(prioritizedSignalsCollection);

    localStorageReference.setItem(
      PRIMARY_STORAGE_CONFIGURATION.VAULT_KEY_LITERAL,
      serializedDataLiteral,
    );
  } catch (_caughtHardwareError: unknown) {
    /** Silencio operativo: la persistencia local de telemetría nunca debe bloquear el hilo principal. */
  }
};
