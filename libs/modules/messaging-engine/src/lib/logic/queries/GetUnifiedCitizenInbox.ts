/**
 * @file libs/modules/messaging-engine/src/lib/logic/queries/GetUnifiedCitizenInbox.ts
 * @section Messaging Logic - Unified Citizen Inbox Orchestrator
 * @description Orquestador superior encargado de coordinar la recuperación y
 * consolidación del buzón ciudadano con trazabilidad SRE unificada y protección PII LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IDirectMessage } from '../../schemas/DirectMessage.schema';
import type { ISystemNotification } from '../../schemas/SystemNotification.schema';
import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { ConsolidateUnifiedInboxEvents } from '../mappers/ConsolidateUnifiedInboxEvents';
import type { IUnifiedCommunicationEvent } from '../mappers/MapToUnifiedCommunicationEvent';
import { AssembleInboxSnapshot } from './atoms/AssembleInboxSnapshot';
import { BuildInboxQueryFilters } from './atoms/BuildInboxQueryFilters';
import { FetchMessagingLedgerData } from './FetchMessagingLedgerData';

/**
 * Contrato de salida inmutable con el estado consolidado del buzón.
 */
export interface IUnifiedInboxSnapshot {
  readonly unifiedTimelineCollection: IUnifiedCommunicationEvent[];
  readonly metadata: {
    readonly totalItemsQuantityNumeric: number;
    readonly synchronizationTimestampISO: string;
  };
}

const INBOX_ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'MESSAGING_INBOX_ORCHESTRATOR',
);
const INBOX_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_UNIFIED_INBOX_RECOVERY_PIPELINE',
);
const INBOX_SYNCED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INBOX_SYNCHRONIZED_SUCCESSFULLY',
);
const INBOX_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INBOX_ORCHESTRATION_COLLAPSE',
);

/**
 * Recupera el estado íntegro y unificado del buzón del ciudadano.
 *
 * @param citizenIdentifierLiteral - UUID del ciudadano bajo consulta.
 * @param limitQuantityNumeric - Cantidad máxima de elementos por segmento (Default: 20).
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {Promise<IUnifiedInboxSnapshot>} Snapshot inmutable y validado del buzón.
 */
export const GetUnifiedCitizenInbox = async (
  citizenIdentifierLiteral: string,
  limitQuantityNumeric = 20,
  correlationIdentifierFallback?: string,
): Promise<IUnifiedInboxSnapshot> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    INBOX_ORCHESTRATOR_IDENTIFIER,
    INBOX_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IUnifiedInboxSnapshot> => {
      try {
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const { notificationsQueryLiteral, messagesQueryLiteral } =
          BuildInboxQueryFilters(citizenIdentifierLiteral);

        const [rawNotificationsCollection, rawMessagesCollection] = await Promise.all([
          FetchMessagingLedgerData<ISystemNotification>(
            'system_notifications_ledger',
            notificationsQueryLiteral,
            supabaseBaseUrlLiteral,
            serviceRoleKeySecret,
            limitQuantityNumeric,
            correlationIdentifier,
          ),
          FetchMessagingLedgerData<IDirectMessage>(
            'direct_messages_ledger',
            messagesQueryLiteral,
            supabaseBaseUrlLiteral,
            serviceRoleKeySecret,
            limitQuantityNumeric,
            correlationIdentifier,
          ),
        ]);

        const timelineCollection = ConsolidateUnifiedInboxEvents(
          rawNotificationsCollection,
          rawMessagesCollection,
        );
        const finalInboxSnapshot = AssembleInboxSnapshot(timelineCollection);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: INBOX_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: INBOX_SYNCED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Sincronización del buzón unificado completada con éxito.',
          semanticIntentTag: 'UNIFIED_INBOX_SYNCHRONIZED',
          contextMetadataSnapshot: Object.freeze({
            itemCountQuantity: timelineCollection.length,
            citizenMaskLiteral: maskOpaqueUuidLiteral(citizenIdentifierLiteral),
          }),
        });

        return finalInboxSnapshot;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          INBOX_ORCHESTRATOR_IDENTIFIER,
          INBOX_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_ORQUESTACION_DE_BUZON_UNIFICADO_SRE',
          correlationIdentifier,
          { citizenMaskLiteral: maskOpaqueUuidLiteral(citizenIdentifierLiteral) },
        );
      }
    },
  );
};
