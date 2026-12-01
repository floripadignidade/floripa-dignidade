/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/atomic/ExecutePresenceSyncTransaction.ts
 * @section Messaging Logic - Presence Sync Transaction (Server Atom)
 * @description Orquestador servidor encargado de enriquecer la plataforma detectada y
 * delegar en `UpdateUserPresence` sin duplicar validaciones de entorno ni reportes forenses.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { TAvailabilityStatus, TDevicePlatform } from '../../../schemas/UserPresence.schema';
import { IdentifyHardwarePlatform } from '../../atomic/IdentifyHardwarePlatform';
import { normalizeAndReportMessagingErrorAction } from '../../atomic/MessagingOrchestrationHelpers';
import { UpdateUserPresence } from '../UpdateUserPresence';

/**
 * Contrato inmutable de entrada para la transacción servidor de sincronización de presencia.
 */
export interface IPresenceSyncParameters {
  readonly citizenIdentifier: string;
  readonly currentAvailabilityStatus: TAvailabilityStatus;
  readonly customStatusMessageLiteral?: string;
  readonly activePushTokenSecret?: string;
  readonly lastActivePlatformLiteral?: TDevicePlatform;
  readonly lastHeartbeatTimestampISO: string;
  readonly correlationIdentifier: string;
}

const ATOM_IDENTIFIER = ModuleIdentifierSchema.parse('PRESENCE_SYNC_TRANSACTION_ATOM');
const SYNC_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_PRESENCE_SYNCHRONIZATION');
const SYNC_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('PRESENCE_SYNC_SUCCESSFUL');
const SYNC_FAILURE_OPERATION_CODE = OperationCodeSchema.parse('PRESENCE_SYNC_FAILURE');

/**
 * Ejecuta en entorno servidor la mutación de presencia ciudadana hacia Supabase.
 */
export const ExecutePresenceSyncTransaction = async (
  parameters: IPresenceSyncParameters,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(parameters?.correlationIdentifier);

  return await TraceExecutionTime(
    ATOM_IDENTIFIER,
    SYNC_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        const platformIdentifierLiteral =
          parameters.lastActivePlatformLiteral ?? IdentifyHardwarePlatform();

        await UpdateUserPresence(
          {
            citizenIdentifier: parameters.citizenIdentifier,
            currentAvailabilityStatus: parameters.currentAvailabilityStatus,
            lastActivePlatformLiteral: platformIdentifierLiteral,
            lastHeartbeatTimestampISO: parameters.lastHeartbeatTimestampISO,
            ...(parameters.customStatusMessageLiteral !== undefined && {
              customStatusMessageLiteral: parameters.customStatusMessageLiteral,
            }),
            ...(parameters.activePushTokenSecret !== undefined && {
              activePushTokenSecret: parameters.activePushTokenSecret,
            }),
          },
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ATOM_IDENTIFIER,
          operationCodeLiteral: SYNC_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Sincronización de presencia consolidada exitosamente en la nube.',
          semanticIntentTag: 'CITIZEN_HEARTBEAT_SYNC',
          contextMetadataSnapshot: Object.freeze({
            platformLiteral: platformIdentifierLiteral,
            statusLiteral: parameters.currentAvailabilityStatus,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          ATOM_IDENTIFIER,
          SYNC_FAILURE_OPERATION_CODE,
          'FALLO_EN_TRANSACCION_DE_PRESENCIA_SRE',
          correlationIdentifier,
          { attemptedStatusLiteral: parameters.currentAvailabilityStatus },
        );
      }
    },
  );
};
