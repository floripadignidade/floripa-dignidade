/**
 * @file libs/core/telemetry/src/lib/logic/drivers/PruneTelemetryCacheStrategy.ts
 * @section Telemetry Logic - Cache Pruning Strategy Atom
 * @description Átomo puro de retención selectiva de señales en cliente. Prioriza
 * evidencia crítica (`CRITICAL`, `ERROR`, `WARNING`) sobre registros informativos
 * (`INFO`, `DEBUG`) manteniendo el límite máximo de 150 señales y el orden
 * cronológico de la cadena Merkle.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ITelemetrySignal, SeverityLevel } from '../../schemas/TelemetrySignal.schema';

const MAXIMUM_RETENTION_QUANTITY = 150;

const HIGH_PRIORITY_SEVERITY_SET: ReadonlySet<SeverityLevel> = new Set<SeverityLevel>([
  'CRITICAL',
  'ERROR',
  'WARNING',
]);

const resolveTimestampEpochMilliseconds = (timestampLiteral: string): number => {
  const parsedEpochNumeric = Date.parse(timestampLiteral);
  return Number.isNaN(parsedEpochNumeric) ? 0 : parsedEpochNumeric;
};

const partitionSignalsByPriorityAction = (
  telemetrySignalsCollection: readonly ITelemetrySignal[],
): {
  readonly highPrioritySignalsCollection: ITelemetrySignal[];
  readonly lowPrioritySignalsCollection: ITelemetrySignal[];
} => {
  const highPrioritySignalsCollection: ITelemetrySignal[] = [];
  const lowPrioritySignalsCollection: ITelemetrySignal[] = [];

  for (const signalSnapshot of telemetrySignalsCollection) {
    if (HIGH_PRIORITY_SEVERITY_SET.has(signalSnapshot.severityLevelLiteral)) {
      highPrioritySignalsCollection.push(signalSnapshot);
    } else {
      lowPrioritySignalsCollection.push(signalSnapshot);
    }
  }

  return { highPrioritySignalsCollection, lowPrioritySignalsCollection };
};

/**
 * Ejecuta la poda selectiva de una colección de señales priorizando severidades
 * críticas/error/advertencia y preservando la secuencia cronológica resultante.
 *
 * @param telemetrySignalsCollection - Colección acumulada de señales telemétricas.
 * @returns {ITelemetrySignal[]} Colección acotada a `MAXIMUM_RETENTION_QUANTITY` y ordenada cronológicamente.
 */
export const PruneTelemetryCacheStrategy = (
  telemetrySignalsCollection: readonly ITelemetrySignal[],
): ITelemetrySignal[] => {
  if (telemetrySignalsCollection.length <= MAXIMUM_RETENTION_QUANTITY) {
    return [...telemetrySignalsCollection];
  }

  const { highPrioritySignalsCollection, lowPrioritySignalsCollection } =
    partitionSignalsByPriorityAction(telemetrySignalsCollection);

  if (highPrioritySignalsCollection.length >= MAXIMUM_RETENTION_QUANTITY) {
    return highPrioritySignalsCollection.slice(-MAXIMUM_RETENTION_QUANTITY);
  }

  const remainingAllowanceQuantity =
    MAXIMUM_RETENTION_QUANTITY - highPrioritySignalsCollection.length;

  const prunedLowPriorityCollection =
    remainingAllowanceQuantity > 0
      ? lowPrioritySignalsCollection.slice(-remainingAllowanceQuantity)
      : [];

  return [...highPrioritySignalsCollection, ...prunedLowPriorityCollection].sort(
    (firstSignalSnapshot, secondSignalSnapshot) =>
      resolveTimestampEpochMilliseconds(firstSignalSnapshot.occurrenceTimestampISO) -
      resolveTimestampEpochMilliseconds(secondSignalSnapshot.occurrenceTimestampISO),
  );
};
