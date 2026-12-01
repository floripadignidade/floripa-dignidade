/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/CreateCommunicationGroup.ts
 * @section Messaging Logic - Communication Group Orchestrator
 * @description Orquestador encargado de validar autoridad RBAC (`IDENTITY_ACCESS_ROLES_COLLECTION`),
 * validar estructura contra `CommunicationGroupSchema`, enmascarar identificadores (LGPD) y
 * persistir en `communication_groups_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IUserIdentity } from '@floripa-dignidade/contracts';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { ICommunicationGroup } from '../../schemas/CommunicationGroup.schema';
import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { ValidateCommunicationGroupAdn } from '../atomic/ValidateCommunicationGroupAdn';
import { ValidateGroupCreationAuthority } from '../atomic/ValidateGroupCreationAuthority';
import { PersistCommunicationGroup } from '../dispatchers/PersistCommunicationGroup';
import { MapCommunicationGroupToPersistence } from '../mappers/MapCommunicationGroupToPersistence';

const ORCHESTRATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'MESSAGING_GROUP_CREATOR_ORCHESTRATOR',
);
const GROUP_CREATION_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_ACTION_HUB_CREATION_PIPELINE',
);
const GROUP_CREATED_OPERATION_CODE = OperationCodeSchema.parse('ACTION_HUB_CREATED_SUCCESSFULLY');
const GROUP_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('GROUP_CREATION_PIPELINE_COLLAPSE');

/**
 * Crea y persiste un nuevo Círculo de Comunicación tras verificar autoridad jerárquica RBAC.
 */
export const CreateCommunicationGroup = async (
  unvalidatedPayload: unknown,
  actorIdentity: IUserIdentity,
  correlationIdentifierFallback?: string,
): Promise<ICommunicationGroup> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    ORCHESTRATOR_IDENTIFIER,
    GROUP_CREATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ICommunicationGroup> => {
      try {
        await ValidateGroupCreationAuthority(
          actorIdentity.assignedAuthorityRoleLiteral,
          correlationIdentifier,
        );

        const validatedGroupData = ValidateCommunicationGroupAdn(unvalidatedPayload);
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const persistencePayload = MapCommunicationGroupToPersistence(
          validatedGroupData,
          actorIdentity.identityIdentifier,
          correlationIdentifier,
        );

        await PersistCommunicationGroup(
          supabaseBaseUrlLiteral,
          serviceRoleKeySecret,
          persistencePayload,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: GROUP_CREATED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Nuevo Círculo de Comunicación registrado exitosamente en el Ledger.',
          semanticIntentTag: 'COMMUNICATION_GROUP_CREATED',
          contextMetadataSnapshot: Object.freeze({
            groupIdentifier: validatedGroupData.groupIdentifier,
            creatorIdentityMaskLiteral: maskOpaqueUuidLiteral(actorIdentity.identityIdentifier),
            technicalSlugLiteral: validatedGroupData.technicalSlugLiteral,
          }),
        });

        return Object.freeze(validatedGroupData);
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          ORCHESTRATOR_IDENTIFIER,
          GROUP_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_ORQUESTACION_DE_ACTION_HUB_SRE',
          correlationIdentifier,
          { actorMaskLiteral: maskOpaqueUuidLiteral(actorIdentity.identityIdentifier) },
        );
      }
    },
  );
};
