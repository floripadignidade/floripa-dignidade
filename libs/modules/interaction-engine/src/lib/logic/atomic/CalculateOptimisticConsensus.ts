/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/CalculateOptimisticConsensus.ts
 * @section Interaction Logic - Optimistic Consensus Calculator (Atom)
 * @description Átomo de lógica pura encargado de proyectar el impacto inmediato de una
 * reacción ciudadana en el índice de consenso comunitario dentro del intervalo `[0, 1]`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Calcula una proyección optimista acotada en `[0, 1]` del índice de consenso comunitario.
 *
 * @param interactionPolarityNumeric - Valor cuantitativo de la reacción (`1`, `0`, `-1`).
 * @returns {number} Índice de consenso proyectado (`0.5` para neutral, `1.0` para postura definida).
 */
export const CalculateOptimisticConsensus = (interactionPolarityNumeric: number): number =>
  interactionPolarityNumeric === 0 ? 0.5 : 1.0;
