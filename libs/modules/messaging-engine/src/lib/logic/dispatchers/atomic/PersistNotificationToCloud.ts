/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/atomic/PersistNotificationToCloud.ts
 * @section Messaging Logic - Notification Cloud Persistence (Atom)
 * @description Átomo I/O encargado de insertar alertas institucionales en
 * `public.system_notifications_ledger` con timeout SRE (`10_000 ms`) y correlación distribuida.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  createMessagingTimeoutSignalAction,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
} from '../../atomic/MessagingOrchestrationHelpers';
import type { INotificationLedgerRecord } from '../../mappers/MapNotificationToLedgerRecord';
import type { IPrimaryDatabaseHeadersResult } from '../CreatePrimaryDatabaseHeaders';

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('NOTIFICATION_CLOUD_PERSISTENCE_ATOM');
const PERSIST_FAILURE_OPERATION_CODE = OperationCodeSchema.parse(
  'NOTIFICATION_CLOUD_PERSISTENCE_FAULT',
);
const PERSIST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

/**
 * Ejecuta la inserción `POST` hacia `public.system_notifications_ledger`.
 */
export const PersistNotificationToCloud = async (
  cloudUrlLiteral: string,
  securityHeadersSnapshot: IPrimaryDatabaseHeadersResult,
  ledgerRecordSnapshot: INotificationLedgerRecord,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback ?? ledgerRecordSnapshot.correlation_id,
  );
  const timeoutSignal = createMessagingTimeoutSignalAction(
    PERSIST_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  );

  try {
    const networkResponse = await fetch(`${cloudUrlLiteral}/rest/v1/system_notifications_ledger`, {
      method: 'POST',
      headers: {
        ...securityHeadersSnapshot,
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: JSON.stringify(ledgerRecordSnapshot),
      ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
    });

    if (!networkResponse.ok) {
      throw reportMessagingExceptionOnceAction(
        MapHttpErrorToException(networkResponse.status, 'DATABASE_PERSISTENCE_REJECTED', {
          httpStatusCodeNumeric: networkResponse.status,
          correlationIdentifier,
        }),
        correlationIdentifier,
      );
    }
  } catch (caughtExecutionError: unknown) {
    throw normalizeAndReportMessagingErrorAction(
      caughtExecutionError,
      ATOM_MODULE_IDENTIFIER,
      PERSIST_FAILURE_OPERATION_CODE,
      'DATABASE_PERSISTENCE_REJECTED',
      correlationIdentifier,
    );
  }
};
