/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/ManageGroupMembership.ts
 * @section Messaging Logic - Group Membership Mutator (Orchestrator)
 * @description Orquestador encargado de validar la transición `JOIN` / `LEAVE`, resolver
 * credenciales mediante `ValidateEnvironmentContract`, invocar `PersistMembershipTransition`
 * (`?on_conflict=citizen_id,group_id`) y reportar sin duplicar alertas forenses.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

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
import {
  CreatePrimaryDatabaseHeaders,
  type IPrimaryDatabaseHeadersResult,
} from '../dispatchers/CreatePrimaryDatabaseHeaders';
import { PersistMembershipTransition } from '../dispatchers/PersistMembershipTransition';

const MEMBERSHIP_ORCHESTRATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'GROUP_MEMBERSHIP_ORCHESTRATOR',
);
const TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_MEMBERSHIP_TRANSITION_FLOW');
const FAILURE_OPERATION_CODE = OperationCodeSchema.parse('MEMBERSHIP_ORCHESTRATION_COLLAPSE');

const MembershipActionSchema = z
  .object({
    groupIdentifier: z.string().trim().uuid({ message: 'GROUP_IDENTIFIER_MUST_BE_UUID_V4' }),
    citizenIdentifier: z.string().trim().uuid({ message: 'CITIZEN_IDENTIFIER_MUST_BE_UUID_V4' }),
    membershipActionLiteral: z.enum(['JOIN', 'LEAVE']),
  })
  .readonly();

/**
 * Gestiona de forma idempotente la vinculación (`JOIN`) o salida (`LEAVE`) de un ciudadano.
 */
export const ManageGroupMembership = async (
  unvalidatedRequestSnapshot: unknown,
  correlationIdentifierFallback?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    MEMBERSHIP_ORCHESTRATOR_IDENTIFIER,
    TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      try {
        const validationResult = MembershipActionSchema.safeParse(unvalidatedRequestSnapshot);
        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('DATOS_DE_MEMBRESIA_INVALIDOS', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const validatedRequest = validationResult.data;
        const targetStatusLiteral =
          validatedRequest.membershipActionLiteral === 'JOIN' ? 'ACTIVE' : 'LEFT_INACTIVE';

        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const upsertHeadersSnapshot: IPrimaryDatabaseHeadersResult = Object.freeze({
          ...CreatePrimaryDatabaseHeaders(serviceRoleKeySecret, 'minimal'),
          Prefer: 'return=minimal, resolution=merge-duplicates',
        });

        await PersistMembershipTransition(
          supabaseBaseUrlLiteral,
          upsertHeadersSnapshot,
          {
            group_id: validatedRequest.groupIdentifier,
            citizen_id: validatedRequest.citizenIdentifier,
            membership_status: targetStatusLiteral,
            last_action_correlation_id: correlationIdentifier,
            updated_at: new Date().toISOString(),
          },
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: MEMBERSHIP_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: OperationCodeSchema.parse(
            `MEMBERSHIP_${validatedRequest.membershipActionLiteral}_SUCCESS`,
          ),
          correlationIdentifier,
          messageContentLiteral:
            'Membresía grupal actualizada exitosamente: ' +
            `[${validatedRequest.membershipActionLiteral}].`,
          semanticIntentTag: 'COMMUNITY_MEMBERSHIP_TRANSITION',
          contextMetadataSnapshot: Object.freeze({
            groupIdentifier: validatedRequest.groupIdentifier,
            citizenMaskLiteral: maskOpaqueUuidLiteral(validatedRequest.citizenIdentifier),
            targetStatusLiteral,
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          MEMBERSHIP_ORCHESTRATOR_IDENTIFIER,
          FAILURE_OPERATION_CODE,
          'FALLO_EN_ORQUESTACION_DE_MEMBRESIA_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
