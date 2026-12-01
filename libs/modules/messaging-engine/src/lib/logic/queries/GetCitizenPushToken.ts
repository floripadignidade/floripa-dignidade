/**
 * @file libs/modules/messaging-engine/src/lib/logic/queries/GetCitizenPushToken.ts
 * @section Messaging Logic - Presence Sensor (Atom)
 * @description Átomo encargado de recuperar el token Web Push activo vinculado a una
 * identidad en `user_presence_ledger` con timeout SRE (`8_000 ms`), codificación de
 * filtros PostgREST y trazabilidad `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { InternalSystemException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { createMessagingTimeoutSignalAction } from '../atomic/MessagingOrchestrationHelpers';

const PUSH_TOKEN_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

interface IPresencePushTokenRecord {
  readonly push_token?: string | null;
}

/**
 * Consulta `user_presence_ledger` para obtener el token de notificación del dispositivo.
 *
 * @param citizenIdentifier - UUID del ciudadano bajo consulta.
 * @param cloudUrl - URL base del servicio Supabase.
 * @param cloudKey - Llave de servicio autorizada.
 * @param correlationIdentifierFallback - UUID v4 opcional de trazabilidad distribuida.
 * @returns {Promise<string | null>} El token de suscripción o `null` si no existe registro.
 */
export const GetCitizenPushToken = async (
  citizenIdentifier: string,
  cloudUrl: string,
  cloudKey: string,
  correlationIdentifierFallback?: string,
): Promise<string | null> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const normalizedBaseUrlLiteral = cloudUrl.trim().replace(/\/+$/, '');
  const encodedCitizenIdentifier = encodeURIComponent(citizenIdentifier.trim());
  const timeoutSignal = createMessagingTimeoutSignalAction(
    PUSH_TOKEN_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  );

  try {
    const presenceResponse = await fetch(
      `${normalizedBaseUrlLiteral}/rest/v1/user_presence_ledger?citizen_id=eq.${encodedCitizenIdentifier}&select=push_token&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: cloudKey,
          Authorization: `Bearer ${cloudKey}`,
          'X-Floripa-Correlation-ID': correlationIdentifier,
        },
        ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
      },
    );

    if (!presenceResponse.ok) {
      throw new InternalSystemException('FALLO_LECTURA_TOKEN_PRESENCIA', {
        httpStatus: presenceResponse.status,
        correlationIdentifier,
      });
    }

    const presenceDataCollection = (await presenceResponse.json()) as IPresencePushTokenRecord[];
    return presenceDataCollection[0]?.push_token ?? null;
  } catch (caughtExecutionError: unknown) {
    if (caughtExecutionError instanceof InternalSystemException) {
      throw caughtExecutionError;
    }

    throw new InternalSystemException('FALLO_RED_LECTURA_TOKEN_PRESENCIA', {
      originalErrorLiteral:
        caughtExecutionError instanceof Error
          ? caughtExecutionError.message
          : String(caughtExecutionError),
      correlationIdentifier,
    });
  }
};
