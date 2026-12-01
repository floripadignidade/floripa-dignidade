'use client';

/**
 * @file libs/shared/state-store/src/lib/hooks/usePresenceSentry.ts
 * @section Shared State Store - Presence Sensor Hook
 * @description Hook sensorial encargado de monitorear conectividad y visibilidad
 * del navegador mediante listeners pasivos (`{ passive: true }`) y heartbeat cada
 * `120_000 ms`, sincronizando disponibilidad en `useGlobalStateStore`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Rendimiento y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { useCallback, useEffect } from 'react';

import { DetermineTargetPresenceStatus } from '@floripa-dignidade/shared-utility';

import {
  type IGlobalInfrastructureStore,
  useGlobalStateStore,
} from '../GlobalInfrastructureStateStore';

/**
 * @interface IUsePresenceSentryResult
 * @description Contrato de salida inmutable para la verificación del sensor de presencia.
 */
export interface IUsePresenceSentryResult {
  /** Indica si la vigilancia pasiva de presencia está activa en cliente. */
  readonly isSentryActiveBoolean: boolean;
}

const HEARTBEAT_INTERVAL_MILLISECONDS_QUANTITY = 120_000;

/**
 * Monitorea señales de conectividad y visibilidad del documento con listeners pasivos.
 *
 * @returns {IUsePresenceSentryResult} Estado operativo del sensor de presencia.
 */
export const usePresenceSentry = (): IUsePresenceSentryResult => {
  const SetAvailabilityStatusAction = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.SetAvailabilityStatusAction,
  );

  const availabilityStatus = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.availabilityStatus,
  );

  const executePresenceSynchronizationAction = useCallback((): void => {
    if (typeof navigator === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const targetStatusLiteral = DetermineTargetPresenceStatus({
      isNavigatorOnlineBoolean: navigator.onLine,
      documentVisibilityStateLiteral: document.visibilityState,
    });

    if (targetStatusLiteral !== availabilityStatus) {
      SetAvailabilityStatusAction(targetStatusLiteral);
    }
  }, [availabilityStatus, SetAvailabilityStatusAction]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const hardwareListenerOptionsConfiguration = { passive: true };

    window.addEventListener(
      'focus',
      executePresenceSynchronizationAction,
      hardwareListenerOptionsConfiguration,
    );
    window.addEventListener(
      'blur',
      executePresenceSynchronizationAction,
      hardwareListenerOptionsConfiguration,
    );
    window.addEventListener(
      'online',
      executePresenceSynchronizationAction,
      hardwareListenerOptionsConfiguration,
    );
    window.addEventListener(
      'offline',
      executePresenceSynchronizationAction,
      hardwareListenerOptionsConfiguration,
    );
    document.addEventListener(
      'visibilitychange',
      executePresenceSynchronizationAction,
      hardwareListenerOptionsConfiguration,
    );

    const heartbeatTimerReference = setInterval(
      executePresenceSynchronizationAction,
      HEARTBEAT_INTERVAL_MILLISECONDS_QUANTITY,
    );

    executePresenceSynchronizationAction();

    return () => {
      window.removeEventListener('focus', executePresenceSynchronizationAction);
      window.removeEventListener('blur', executePresenceSynchronizationAction);
      window.removeEventListener('online', executePresenceSynchronizationAction);
      window.removeEventListener('offline', executePresenceSynchronizationAction);
      document.removeEventListener('visibilitychange', executePresenceSynchronizationAction);
      clearInterval(heartbeatTimerReference);
    };
  }, [executePresenceSynchronizationAction]);

  return {
    isSentryActiveBoolean: true,
  };
};
