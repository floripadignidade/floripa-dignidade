'use client';

/**
 * @file libs/modules/messaging-engine/src/lib/logic/hooks/usePresenceTransmissionConnector.ts
 * @section Messaging Logic - Presence Transmission (Hook)
 * @description Orquestador sensorial en navegador encargado de vincular la memoria reactiva
 * del ciudadano (`IGlobalInfrastructureStore`) con el endpoint servidor `/api/presence/sync`
 * sin importar ni exponer credenciales de servidor en el bundle cliente.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Browser Isolation).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { useEffect, useRef } from 'react';

import {
  type IGlobalInfrastructureStore,
  useGlobalStateStore,
} from '@floripa-dignidade/shared-state-store';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { CalculatePresenceStateSignature } from '../atomic/CalculatePresenceStateSignature';
import { IdentifyHardwarePlatform } from '../atomic/IdentifyHardwarePlatform';

const HOOK_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'PRESENCE_TRANSMISSION_CONNECTOR_HOOK',
);

const PRESENCE_SYNC_STARTED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('PRESENCE_SYNC_STARTED');

const PRESENCE_SYNC_COMPLETED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('PRESENCE_SYNC_COMPLETED');

const PRESENCE_SYNC_FAILED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PRESENCE_SYNC_CLIENT_FAULT',
);

const PRESENCE_DEBOUNCE_DELAY_IN_MILLISECONDS_QUANTITY = 1_500;
const PRESENCE_GATEWAY_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;
const PRESENCE_GATEWAY_ENDPOINT_LITERAL = '/api/presence/sync';

/**
 * Hook React encargado de vigilar y sincronizar el pulso de presencia ciudadana vía HTTP.
 *
 * @param citizenIdentifierLiteral - UUID v4 del ciudadano activo.
 */
export const usePresenceTransmissionConnector = (
  citizenIdentifierLiteral: string | undefined,
): void => {
  const activePushTokenSecret = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.activePushTokenSecret,
  );
  const availabilityStatus = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.availabilityStatus,
  );
  const customStatusMessageLiteral = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.customStatusMessageLiteral,
  );
  const lastHeartbeatTimestampISO = useGlobalStateStore(
    (state: IGlobalInfrastructureStore) => state.lastHeartbeatTimestampISO,
  );

  const lastSynchronizedSignatureReference = useRef<string>('');
  const isComponentMountedBooleanReference = useRef<boolean>(true);

  useEffect(() => {
    isComponentMountedBooleanReference.current = true;

    if (!citizenIdentifierLiteral) {
      return;
    }

    const currentStatusSignatureLiteral = CalculatePresenceStateSignature({
      availabilityStatusLiteral: availabilityStatus,
      customStatusMessageLiteral: customStatusMessageLiteral ?? '',
      pushSubscriptionTokenSecret: activePushTokenSecret ?? '',
    });

    if (currentStatusSignatureLiteral === lastSynchronizedSignatureReference.current) {
      return;
    }

    const synchronizePresenceAction = async (): Promise<void> => {
      if (!isComponentMountedBooleanReference.current || typeof globalThis.fetch !== 'function') {
        return;
      }

      const correlationIdentifier = ResolveCorrelationIdentifier();
      const detectedPlatformLiteral = IdentifyHardwarePlatform();

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: HOOK_IDENTIFIER,
        operationCodeLiteral: PRESENCE_SYNC_STARTED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'Iniciando despacho de pulso de presencia hacia /api/presence/sync.',
        semanticIntentTag: 'PRESENCE_HEARTBEAT_DISPATCH_START',
        contextMetadataSnapshot: Object.freeze({
          availabilityStatusLiteral: availabilityStatus,
        }),
      });

      try {
        const requestPayloadSnapshot = {
          citizenIdentifier: citizenIdentifierLiteral,
          currentAvailabilityStatus: availabilityStatus,
          lastActivePlatformLiteral: detectedPlatformLiteral,
          lastHeartbeatTimestampISO,
          correlationIdentifier,
          ...(customStatusMessageLiteral !== undefined && { customStatusMessageLiteral }),
          ...(activePushTokenSecret !== undefined && { activePushTokenSecret }),
        };

        const timeoutSignal =
          typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(PRESENCE_GATEWAY_TIMEOUT_IN_MILLISECONDS_QUANTITY)
            : undefined;

        const gatewayResponse = await globalThis.fetch(PRESENCE_GATEWAY_ENDPOINT_LITERAL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
          credentials: 'same-origin',
          body: JSON.stringify(requestPayloadSnapshot),
          ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
        });

        if (!gatewayResponse.ok) {
          throw new Error(`PRESENCE_GATEWAY_HTTP_${gatewayResponse.status}`);
        }

        lastSynchronizedSignatureReference.current = currentStatusSignatureLiteral;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'DEBUG',
          moduleIdentifierLiteral: HOOK_IDENTIFIER,
          operationCodeLiteral: PRESENCE_SYNC_COMPLETED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Sincronización de presencia finalizada con éxito.',
          semanticIntentTag: 'PRESENCE_HEARTBEAT_DISPATCH_COMPLETED',
          contextMetadataSnapshot: Object.freeze({
            availabilityStatusLiteral: availabilityStatus,
          }),
        });
      } catch {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'WARNING',
          moduleIdentifierLiteral: HOOK_IDENTIFIER,
          operationCodeLiteral: PRESENCE_SYNC_FAILED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'No se pudo sincronizar la presencia en el servidor; se reintentará en el próximo pulso.',
          semanticIntentTag: 'PRESENCE_HEARTBEAT_DISPATCH_RETRY_PENDING',
          contextMetadataSnapshot: Object.freeze({
            availabilityStatusLiteral: availabilityStatus,
          }),
        });
      }
    };

    const synchronizationTimerReference = setTimeout(() => {
      void synchronizePresenceAction();
    }, PRESENCE_DEBOUNCE_DELAY_IN_MILLISECONDS_QUANTITY);

    return () => {
      clearTimeout(synchronizationTimerReference);
      isComponentMountedBooleanReference.current = false;
    };
  }, [
    activePushTokenSecret,
    availabilityStatus,
    citizenIdentifierLiteral,
    customStatusMessageLiteral,
    lastHeartbeatTimestampISO,
  ]);
};
