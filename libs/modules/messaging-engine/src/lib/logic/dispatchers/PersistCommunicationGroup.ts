/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/PersistCommunicationGroup.ts
 * @section Messaging Logic - Group Persistence Dispatcher (Atom)
 * @description Átomo I/O encargado de insertar círculos de comunicación en
 * `public.communication_groups_ledger` mediante `CreatePrimaryDatabaseHeaders`, timeout SRE
 * (`10_000 ms`) y correlación `X-Floripa-Correlation-ID`.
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
} from '../atomic/MessagingOrchestrationHelpers';
import type { ICommunicationGroupPersistence } from '../mappers/MapCommunicationGroupToPersistence';
import { CreatePrimaryDatabaseHeaders } from './CreatePrimaryDatabaseHeaders';

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('COMMUNICATION_GROUP_PERSISTENCE_ATOM');
const PERSIST_FAILURE_OPERATION_CODE = OperationCodeSchema.parse(
  'COMMUNICATION_GROUP_PERSISTENCE_FAULT',
);
const GROUP_PERSIST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

/**
 * Persiste un nuevo círculo de comunicación en `public.communication_groups_ledger`.
 */
export const PersistCommunicationGroup = async (
  cloudUrlLiteral: string,
  cloudKeySecret: string,
  payloadSnapshot: ICommunicationGroupPersistence,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(payloadSnapshot.correlation_id);
  const timeoutSignal = createMessagingTimeoutSignalAction(
    GROUP_PERSIST_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  );
  const baseHeadersSnapshot = CreatePrimaryDatabaseHeaders(cloudKeySecret, 'minimal');

  try {
    const response = await fetch(`${cloudUrlLiteral}/rest/v1/communication_groups_ledger`, {
      method: 'POST',
      headers: {
        ...baseHeadersSnapshot,
        Prefer: 'return=minimal, resolution=merge-duplicates',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: JSON.stringify(payloadSnapshot),
      ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
    });

    if (!response.ok) {
      throw reportMessagingExceptionOnceAction(
        MapHttpErrorToException(response.status, 'COMMUNICATION_GROUP_PERSISTENCE_REJECTED', {
          httpStatusCodeNumeric: response.status,
          groupIdentifier: payloadSnapshot.group_id,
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
      'COMMUNICATION_GROUP_PERSISTENCE_COLLAPSE',
      correlationIdentifier,
      { groupIdentifier: payloadSnapshot.group_id },
    );
  }
};
