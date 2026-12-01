/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/TransmitPushSignal.ts
 * @section Messaging Logic - Web Push Gateway Transmitter (Atom)
 * @description Átomo I/O encargado del envío hacia la Edge Function `deliver-push-signal`
 * con timeout SRE (`8_000 ms`) y cabecera estándar `X-Floripa-Correlation-ID`.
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

import type { IPushPayload } from '../../schemas/PushPayload.schema';
import {
  createMessagingTimeoutSignalAction,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
} from '../atomic/MessagingOrchestrationHelpers';
import type { IPrimaryDatabaseHeadersResult } from './CreatePrimaryDatabaseHeaders';

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('WEB_PUSH_SIGNAL_TRANSMITTER_ATOM');
const TRANSMIT_FAILURE_OPERATION_CODE = OperationCodeSchema.parse('PUSH_GATEWAY_TRANSMIT_FAULT');
const PUSH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

/**
 * Despacha el payload visual Web Push hacia la Edge Function `deliver-push-signal`.
 */
export const TransmitPushSignal = async (
  cloudUrlLiteral: string,
  securityHeadersSnapshot: IPrimaryDatabaseHeadersResult,
  targetTokenSecret: string,
  payloadSnapshot: IPushPayload,
  correlationIdentifierFallback: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const timeoutSignal = createMessagingTimeoutSignalAction(PUSH_TIMEOUT_IN_MILLISECONDS_QUANTITY);

  try {
    const outgoingResponse = await fetch(`${cloudUrlLiteral}/functions/v1/deliver-push-signal`, {
      method: 'POST',
      headers: {
        ...securityHeadersSnapshot,
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: JSON.stringify({
        targetTokenSecret,
        notificationData: payloadSnapshot,
        correlationIdentifier,
      }),
      ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
    });

    if (!outgoingResponse.ok) {
      throw reportMessagingExceptionOnceAction(
        MapHttpErrorToException(outgoingResponse.status, 'FALLO_TRANSMISION_PUSH_GATEWAY', {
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
      TRANSMIT_FAILURE_OPERATION_CODE,
      'FALLO_TRANSMISION_PUSH_GATEWAY',
      correlationIdentifier,
    );
  }
};
