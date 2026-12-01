/**
 * @file libs/shared/state-store/src/lib/slices/createPresenceSlice.ts
 * @section Shared State Store - User Presence and Push Slice
 * @description Segmento encargado de gestionar la disponibilidad ciudadana en tiempo real,
 * la marca temporal del último pulso de presencia y la referencia de suscripción Push (PWA).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { StateCreator } from 'zustand';

import { AvailabilityStatusEnum, type IGlobalStateADN } from '../schemas/GlobalState.schema';

const DETERMINISTIC_INITIAL_HEARTBEAT_ISO = '1970-01-01T00:00:00.000Z';

/**
 * @interface IPresenceActions
 * @description Acciones atómicas para la actualización del estado de presencia ciudadana.
 */
export interface IPresenceActions {
  /** Transiciona el estado ontológico de disponibilidad (`ONLINE`, `AWAY`, `DO_NOT_DISTURB`, `OFFLINE`). */
  readonly SetAvailabilityStatusAction: (
    status: IGlobalStateADN['presence']['availabilityStatus'],
  ) => void;
  /** Registra el token de suscripción para notificaciones Web Push (PWA). */
  readonly RegisterPushTokenAction: (token: string) => void;
  /** Define el mensaje corto de contexto ciudadano (máximo `60` caracteres). */
  readonly SetCustomStatusMessageAction: (message: string) => void;
}

/**
 * @name TPresenceSlice
 * @description Unión inmutable del dominio de presencia y sus acciones de mutación.
 */
export type TPresenceSlice = IGlobalStateADN['presence'] & IPresenceActions;

/**
 * Crea el segmento de presencia y contexto PWA con estado inicial determinista para SSR.
 *
 * @param set - Mutador atómico proporcionado por Zustand.
 * @returns {TPresenceSlice} Estado inicial determinista y acciones puras de presencia.
 */
export const createPresenceSlice: StateCreator<TPresenceSlice, [], [], TPresenceSlice> = (set) => ({
  availabilityStatus: 'OFFLINE',
  customStatusMessageLiteral: '',
  activePushTokenSecret: undefined,
  lastHeartbeatTimestampISO: DETERMINISTIC_INITIAL_HEARTBEAT_ISO,

  SetAvailabilityStatusAction: (status): void => {
    const validationResult = AvailabilityStatusEnum.safeParse(status);
    if (!validationResult.success) {
      return;
    }

    set({
      availabilityStatus: validationResult.data,
      lastHeartbeatTimestampISO: new Date().toISOString(),
    });
  },

  RegisterPushTokenAction: (token: string): void => {
    if (typeof token !== 'string' || token.trim().length === 0) {
      return;
    }

    set({
      activePushTokenSecret: token.trim(),
    });
  },

  SetCustomStatusMessageAction: (message: string): void => {
    const sanitizedMessageLiteral =
      typeof message === 'string' ? message.trim().substring(0, 60) : '';

    set({
      customStatusMessageLiteral: sanitizedMessageLiteral,
    });
  },
});
