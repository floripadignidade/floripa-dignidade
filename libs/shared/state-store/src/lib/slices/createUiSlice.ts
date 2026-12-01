/**
 * @file libs/shared/state-store/src/lib/slices/createUiSlice.ts
 * @section Shared State Store - UI Navigation Slice
 * @description Gestiona el estado volátil de los componentes de interfaz.
 * Estas propiedades se excluyen de la persistencia en almacenamiento local
 * para garantizar un arranque limpio y consistente (ADR 0025).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { StateCreator } from 'zustand';

import type { IGlobalStateADN } from '../schemas/GlobalState.schema';

/**
 * @interface IUiActions
 * @description Acciones atómicas para el control del estado efímero de navegación y modales.
 */
export interface IUiActions {
  readonly SetSearchPanelState: (isOpenBoolean: boolean) => void;
  readonly SetMobileMenuState: (isOpenBoolean: boolean) => void;
  readonly OpenModalAction: (modalIdentifierLiteral: string) => void;
  readonly CloseAllModalsAction: () => void;
}

/**
 * @name TUiSlice
 * @description Unión inmutable del dominio de interfaz efímera y sus mutadores.
 */
export type TUiSlice = IGlobalStateADN['ui'] & IUiActions;

/**
 * Crea el segmento volátil de interfaz para el almacén global de Zustand.
 *
 * @param set - Mutador atómico proporcionado por Zustand.
 * @returns {TUiSlice} Estado inicial volátil y acciones de navegación.
 */
export const createUiSlice: StateCreator<TUiSlice, [], [], TUiSlice> = (set) => ({
  isSearchPanelOpenBoolean: false,
  isMobileMenuOpenBoolean: false,
  activeModalIdentifierLiteral: null,

  SetSearchPanelState: (isOpenBoolean: boolean): void =>
    set({ isSearchPanelOpenBoolean: Boolean(isOpenBoolean) }),

  SetMobileMenuState: (isOpenBoolean: boolean): void =>
    set({ isMobileMenuOpenBoolean: Boolean(isOpenBoolean) }),

  OpenModalAction: (modalIdentifierLiteral: string): void => {
    const normalizedIdentifierLiteral =
      typeof modalIdentifierLiteral === 'string' ? modalIdentifierLiteral.trim() : '';
    if (normalizedIdentifierLiteral.length === 0) {
      return;
    }

    set({ activeModalIdentifierLiteral: normalizedIdentifierLiteral });
  },

  CloseAllModalsAction: (): void => set({ activeModalIdentifierLiteral: null }),
});
