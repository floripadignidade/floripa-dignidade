/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/PersistDirectMessageTransaction.ts
 * @section Messaging Logic - Direct Message Persistence Dispatcher (Atom)
 * @description Átomo I/O encargado de insertar mensajes directos en
 * `public.direct_messages_ledger` con timeout SRE (`10_000 ms`) y correlación distribuida.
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
import type { IDirectMessagePersistenceRecord } from '../mappers/MapDirectMessageToPersistence';
import type { IPrimaryDatabaseHeadersResult } from './CreatePrimaryDatabaseHeaders';

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('DIRECT_MESSAGE_PERSISTENCE_ATOM');
const PERSIST_FAILURE_OPERATION_CODE = OperationCodeSchema.parse(
  'DIRECT_MESSAGE_PERSISTENCE_FAULT',
);
const MESSAGE_PERSIST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

/**
 * Ejecuta la inserción física del mensaje directo en `public.direct_messages_ledger`.
 */
export const PersistDirectMessageTransaction = async (
  cloudUrlLiteral: string,
  securityHeadersSnapshot: IPrimaryDatabaseHeadersResult,
  mappedPayloadSnapshot: IDirectMessagePersistenceRecord,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback ?? mappedPayloadSnapshot.correlation_id,
  );
  const timeoutSignal = createMessagingTimeoutSignalAction(
    MESSAGE_PERSIST_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  );

  try {
    const outgoingResponse = await fetch(`${cloudUrlLiteral}/rest/v1/direct_messages_ledger`, {
      method: 'POST',
      headers: {
        ...securityHeadersSnapshot,
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: JSON.stringify(mappedPayloadSnapshot),
      ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
    });

    if (!outgoingResponse.ok) {
      throw reportMessagingExceptionOnceAction(
        MapHttpErrorToException(outgoingResponse.status, 'FALLO_FISICO_PERSISTENCIA_MENSAJERIA', {
          httpStatusCodeNumeric: outgoingResponse.status,
          statusTextLiteral: outgoingResponse.statusText,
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
      'FALLO_FISICO_PERSISTENCIA_MENSAJERIA',
      correlationIdentifier,
    );
  }
};
