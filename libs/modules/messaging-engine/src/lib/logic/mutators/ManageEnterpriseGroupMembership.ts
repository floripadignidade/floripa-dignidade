/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/ManageEnterpriseGroupMembership.ts
 * @section Messaging Logic - Enterprise Group Membership Mutator (Orchestrator)
 * @description Orquestador encargado de ejecutar transiciones de estado sobre membresías
 * ciudadanas con control de autorización obligatorio cuando se aplica moderación
 * (`BANNED_BY_MODERATION`), validación Zod, masking LGPD y reporte forense único.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TIdentityAccessRole } from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { ValidateGroupCreationAuthority } from '../atomic/ValidateGroupCreationAuthority';
import { CreatePrimaryDatabaseHeaders } from '../dispatchers/CreatePrimaryDatabaseHeaders';
import { PersistMembershipTransition } from '../dispatchers/PersistMembershipTransition';
import {
  type IManageGroupMembershipParameters,
  ManageGroupMembershipParametersSchema,
  type TMembershipStatus,
} from './atomic/schemas/ManageGroupMembership.schema';

export {
  ManageGroupMembershipParametersSchema,
  type IManageGroupMembershipParameters,
  type TMembershipStatus,
};

const MEMBERSHIP_ORCHESTRATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'ENTERPRISE_GROUP_MEMBERSHIP_ORCHESTRATOR',
);
const STATE_SYNCHRONIZED_OPERATION_CODE = OperationCodeSchema.parse(
  'MEMBERSHIP_STATE_SYNCHRONIZED',
);
const TRANSITION_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse(
  'MEMBERSHIP_TRANSITION_COLLAPSE',
);

/**
 * Ejecuta una transición de estado sobre la membresía de un ciudadano en un grupo.
 */
export const ManageEnterpriseGroupMembership = async (
  groupIdentifierLiteral: string,
  citizenIdentifierLiteral: string,
  targetStatusLiteral: TMembershipStatus,
  correlationIdentifierFallback?: string,
  actorAuthorityRoleLiteral?: TIdentityAccessRole,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    MEMBERSHIP_ORCHESTRATOR_IDENTIFIER,
    OperationCodeSchema.parse(`EXECUTE_MEMBERSHIP_TRANSITION_TO_${targetStatusLiteral}`),
    correlationIdentifier,
    async (): Promise<boolean> => {
      try {
        const validationResult = ManageGroupMembershipParametersSchema.safeParse({
          groupIdentifierLiteral,
          citizenIdentifierLiteral,
          targetStatusLiteral,
        });

        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('PARAMETROS_MUTACION_MEMBRESIA_INVALIDOS', {
              validationIssuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        if (targetStatusLiteral === 'BANNED_BY_MODERATION') {
          await ValidateGroupCreationAuthority(
            actorAuthorityRoleLiteral ?? '',
            correlationIdentifier,
          );
        }

        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const securityHeadersSnapshot = CreatePrimaryDatabaseHeaders(
          serviceRoleKeySecret,
          'minimal',
        );

        await PersistMembershipTransition(
          supabaseBaseUrlLiteral,
          securityHeadersSnapshot,
          Object.freeze({
            group_id: validationResult.data.groupIdentifierLiteral,
            citizen_id: validationResult.data.citizenIdentifierLiteral,
            membership_status: validationResult.data.targetStatusLiteral,
            last_action_correlation_id: correlationIdentifier,
            updated_at: new Date().toISOString(),
          }),
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: targetStatusLiteral === 'BANNED_BY_MODERATION' ? 'WARNING' : 'INFO',
          moduleIdentifierLiteral: MEMBERSHIP_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: STATE_SYNCHRONIZED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: `Estado de membresía institucional actualizado exitosamente: [${targetStatusLiteral}].`,
          semanticIntentTag: 'COMMUNITY_GOVERNANCE_MUTATION',
          contextMetadataSnapshot: Object.freeze({
            groupIdentifierLiteral: validationResult.data.groupIdentifierLiteral,
            citizenMaskLiteral: maskOpaqueUuidLiteral(
              validationResult.data.citizenIdentifierLiteral,
            ),
            targetStatusLiteral: validationResult.data.targetStatusLiteral,
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          MEMBERSHIP_ORCHESTRATOR_IDENTIFIER,
          TRANSITION_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_TRANSICION_DE_MEMBRESIA_SRE',
          correlationIdentifier,
          { targetStatusLiteral },
        );
      }
    },
  );
};
