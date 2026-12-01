/**
 * @file libs/shared/utility/src/logic/DetermineTargetPresenceStatus.ts
 * @section Shared Utility - Presence Determination Atom
 * @description Función hoja pura encargada de resolver el estado de disponibilidad
 * ciudadana en cliente a partir de señales físicas de red y visibilidad del documento,
 * sin dependencias externas ni efectos secundarios.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @name TPresenceStatusLiteral
 * @description Estados ontológicos de disponibilidad ciudadana evaluados en cliente.
 */
export type TPresenceStatusLiteral = 'ONLINE' | 'AWAY' | 'DO_NOT_DISTURB' | 'OFFLINE';

/**
 * @interface IPresenceHardwareSignals
 * @description Snapshot inmutable de señales físicas capturadas del navegador.
 */
interface IPresenceHardwareSignals {
  /** Estado de conectividad de red reportado por `navigator.onLine`. */
  readonly isNavigatorOnlineBoolean: boolean;
  /** Estado de visibilidad del documento reportado por `document.visibilityState`. */
  readonly documentVisibilityStateLiteral: 'visible' | 'hidden' | string;
}

/**
 * Resuelve el estado de presencia priorizando integridad de red sobre visibilidad.
 *
 * @param signalsSnapshot - Señales físicas actuales de conectividad y visibilidad.
 * @returns {TPresenceStatusLiteral} Estado ontológico resultante.
 */
export const DetermineTargetPresenceStatus = (
  signalsSnapshot: IPresenceHardwareSignals,
): TPresenceStatusLiteral => {
  if (!signalsSnapshot.isNavigatorOnlineBoolean) {
    return 'OFFLINE';
  }

  if (signalsSnapshot.documentVisibilityStateLiteral === 'hidden') {
    return 'AWAY';
  }

  return 'ONLINE';
};
