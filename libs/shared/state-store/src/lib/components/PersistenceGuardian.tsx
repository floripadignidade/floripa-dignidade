'use client';

/**
 * @file libs/shared/state-store/src/lib/components/PersistenceGuardian.tsx
 * @section Shared State Store - Network Connectivity Guardian
 * @description Proveedor cliente encargado de sincronizar las transiciones de
 * conectividad física del navegador (`online` / `offline`) con el almacén global
 * reactivo (`ADR 0025`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Tolerancia a Fallos).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useEffect } from 'react';

import { useGlobalStateStore } from '../GlobalInfrastructureStateStore';

interface IPersistenceGuardianProperties {
  readonly children: React.ReactNode;
}

/**
 * Sincroniza el estado de red del navegador con `useGlobalStateStore` sin bloquear renderizado.
 *
 * @param propertiesSnapshot - Nodos hijos React envueltos por el proveedor de conectividad.
 * @returns {React.ReactElement} Fragmento React transparente con sensores pasivos activos.
 */
export const PersistenceGuardian: React.FC<IPersistenceGuardianProperties> = ({ children }) => {
  const UpdateNetworkStatusAction = useGlobalStateStore((state) => state.UpdateNetworkStatusAction);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return;
    }

    const handleConnectivityChangeEvent = (): void => {
      UpdateNetworkStatusAction(navigator.onLine);
    };

    const listenerOptionsSnapshot = { passive: true };
    window.addEventListener('online', handleConnectivityChangeEvent, listenerOptionsSnapshot);
    window.addEventListener('offline', handleConnectivityChangeEvent, listenerOptionsSnapshot);
    handleConnectivityChangeEvent();

    return () => {
      window.removeEventListener('online', handleConnectivityChangeEvent);
      window.removeEventListener('offline', handleConnectivityChangeEvent);
    };
  }, [UpdateNetworkStatusAction]);

  return <>{children}</>;
};
