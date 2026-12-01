/**
 * @file libs/shared/state-store/src/lib/slices/createGovernanceSlice.ts
 * @section Shared State Store - Democratic Governance Slice
 * @description Segmento de estado encargado de gestionar la delegación de mandato de voto,
 * la colección de grupos favoritos y la antigüedad comunitaria con validación Zod en mutaciones.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';
import type { StateCreator } from 'zustand';

import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import {
  type IGlobalStateADN,
  StateCitizenIdentifierSchema,
  StateGroupIdentifierSchema,
} from '../schemas/GlobalState.schema';

const GOVERNANCE_SLICE_MODULE_IDENTIFIER: ModuleIdentifier =
  ModuleIdentifierSchema.parse('STATE_GOVERNANCE_SLICE');

const emitGovernanceValidationWarningAction = (
  operationCodeLiteral: string,
  messageContentLiteral: string,
  validationIssuesSnapshot: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: GOVERNANCE_SLICE_MODULE_IDENTIFIER,
    operationCodeLiteral: OperationCodeSchema.parse(operationCodeLiteral) as OperationCode,
    correlationIdentifier: GenerateCorrelationIdentifier(),
    messageContentLiteral,
    semanticIntentTag: 'STATE_MUTATION_CONTRACT_WARNING',
    contextMetadataSnapshot: Object.freeze(validationIssuesSnapshot),
  });
};

/**
 * @interface IGovernanceActions
 * @description Acciones validadas para la gestión de delegación de voto y grupos favoritos.
 */
export interface IGovernanceActions {
  /** Asigna un mandatario validado (UUID v4) para el ejercicio de delegación de voto. */
  readonly DelegateVotingMandateAction: (mandataryIdentifier: string) => void;
  /** Revoca cualquier delegación de voto activa. */
  readonly RevokeVotingMandateAction: () => void;
  /** @deprecated Utilizar `DelegateVotingMandateAction`. */
  readonly DelegateSovereigntyAction: (mandataryIdentifier: string) => void;
  /** @deprecated Utilizar `RevokeVotingMandateAction`. */
  readonly ReclaimSovereigntyAction: () => void;
  /** Alterna la pertenencia de un grupo validado (UUID v4) en la lista de favoritos. */
  readonly ToggleFavoriteGroupAction: (groupIdentifier: string) => void;
  /** Actualiza el nivel entero no negativo de antigüedad comunitaria. */
  readonly UpdateCommunitySeniorityAction: (seniorityLevel: number) => void;
}

/**
 * @name TGovernanceSlice
 * @description Unión inmutable del dominio de gobernanza y sus acciones de mutación.
 */
export type TGovernanceSlice = IGlobalStateADN['governance'] & IGovernanceActions;

/**
 * Crea el segmento de gobernanza comunitaria y grupos favoritos para el almacén global.
 *
 * @param set - Mutador atómico proporcionado por Zustand.
 * @returns {TGovernanceSlice} Estado inicial y acciones validadas de gobernanza.
 */
export const createGovernanceSlice: StateCreator<TGovernanceSlice, [], [], TGovernanceSlice> = (
  set,
) => {
  const delegateMandateAction = (mandataryIdentifier: string): void => {
    const validationResult = StateCitizenIdentifierSchema.safeParse(mandataryIdentifier);
    if (!validationResult.success) {
      emitGovernanceValidationWarningAction(
        'GOVERNANCE_MANDATARY_CONTRACT_VIOLATION',
        'Identificador de mandatario inválido; mutación descartada para proteger persistencia.',
        { validationIssuesCollection: validationResult.error.flatten().formErrors },
      );
      return;
    }

    set({ activeMandataryIdentifier: validationResult.data });
  };

  const revokeMandateAction = (): void => {
    set({ activeMandataryIdentifier: null });
  };

  return {
    activeMandataryIdentifier: null,
    isIdentityBiometricallyVerifiedBoolean: false,
    communitySeniorityLevelQuantity: 0,
    favoriteGroupsCollection: [],

    DelegateVotingMandateAction: delegateMandateAction,
    RevokeVotingMandateAction: revokeMandateAction,
    DelegateSovereigntyAction: delegateMandateAction,
    ReclaimSovereigntyAction: revokeMandateAction,

    ToggleFavoriteGroupAction: (groupIdentifier: string): void => {
      const validationResult = StateGroupIdentifierSchema.safeParse(groupIdentifier);
      if (!validationResult.success) {
        emitGovernanceValidationWarningAction(
          'GOVERNANCE_GROUP_CONTRACT_VIOLATION',
          'Identificador de grupo inválido; mutación descartada.',
          { validationIssuesCollection: validationResult.error.flatten().formErrors },
        );
        return;
      }

      const validatedGroupIdentifier = validationResult.data;
      set((state) => {
        const isGroupAlreadyFavoritedBoolean =
          state.favoriteGroupsCollection.includes(validatedGroupIdentifier);

        return {
          favoriteGroupsCollection: isGroupAlreadyFavoritedBoolean
            ? state.favoriteGroupsCollection.filter(
                (storedIdentifier) => storedIdentifier !== validatedGroupIdentifier,
              )
            : [...state.favoriteGroupsCollection, validatedGroupIdentifier],
        };
      });
    },

    UpdateCommunitySeniorityAction: (seniorityLevel: number): void => {
      const validationResult = z.number().int().nonnegative().safeParse(seniorityLevel);
      if (!validationResult.success) {
        emitGovernanceValidationWarningAction(
          'GOVERNANCE_SENIORITY_CONTRACT_VIOLATION',
          'Nivel de antigüedad comunitaria inválido; se esperaba entero no negativo.',
          { validationIssuesCollection: validationResult.error.flatten().formErrors },
        );
        return;
      }

      set({ communitySeniorityLevelQuantity: validationResult.data });
    },
  };
};
