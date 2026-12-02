/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/ExecutePostgresSocketHandshake.ts
 * @section Infrastructure Auditor - PostgreSQL Socket Handshake Engine (Atom)
 * @description Átomo de red de bajo nivel encargado exclusivamente de establecer
 * la conexión TCP/TLS contra el puerto de PostgreSQL, enviar el paquete 'SSLRequest'
 * nativo, aplicar verificación estricta con certificado raíz PEM cuando está
 * disponible y medir la latencia física del socket.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import * as networkModule from 'node:net';
import * as transportLayerSecurityModule from 'node:tls';

/**
 * @constant MAXIMUM_NETWORK_HANDSHAKE_TIMEOUT_IN_MILLISECONDS_QUANTITY
 * Límite estricto de espera de red (SRE) para abortar la conexión del socket.
 */
const MAXIMUM_NETWORK_HANDSHAKE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 5000;

/**
 * @constant POSTGRESQL_SSL_REQUEST_HEADER_PACKET_BUFFER
 * Paquete de 8 bytes oficial del protocolo PostgreSQL Frontend/Backend.
 * Longitud: 8 bytes (Int32), Código de Solicitud SSL: 80877103 (1234.5679 en formato Int32).
 */
const POSTGRESQL_SSL_REQUEST_HEADER_PACKET_BUFFER = Buffer.from([
  0x00, 0x00, 0x00, 0x08, 0x04, 0xd2, 0x16, 0x2f,
]);

/**
 * @interface IPostgresHandshakeResult
 * @description Contrato inmutable que estructura el diagnóstico físico de la conexión TCP/TLS.
 */
export interface IPostgresHandshakeResult {
  readonly isReachableBoolean: boolean;
  readonly latencyInMillisecondsQuantity: number;
  readonly diagnosticMessageLiteral: string;
}

const normalizeRootCertificatePemAction = (
  rootCertificatePemLiteral?: string,
): string | undefined => {
  if (typeof rootCertificatePemLiteral !== 'string') {
    return undefined;
  }

  const normalizedCertificatePemLiteral = rootCertificatePemLiteral.replace(/\\n/g, '\n').trim();
  return normalizedCertificatePemLiteral.length > 0 ? normalizedCertificatePemLiteral : undefined;
};

/**
 * Ejecuta una sonda socket TCP de bajo nivel y verificación SSL contra el host de PostgreSQL.
 *
 * @param targetHostLiteral - Dirección de red o dominio del servidor de base de datos.
 * @param targetPortQuantity - Puerto TCP del servicio de base de datos.
 * @param isSecureSocketsLayerRequiredBoolean - Indica si la conexión exige cifrado TLS.
 * @param rootCertificatePemLiteral - Certificado raíz PEM opcional para verificación estricta TLS.
 * @returns {Promise<IPostgresHandshakeResult>} Snapshot inmutable con el veredicto del socket.
 */
export const ExecutePostgresSocketHandshake = async (
  targetHostLiteral: string,
  targetPortQuantity: number,
  isSecureSocketsLayerRequiredBoolean: boolean,
  rootCertificatePemLiteral?: string,
): Promise<IPostgresHandshakeResult> => {
  const executionStartTimestampNumeric = performance.now();
  const normalizedCertificatePemLiteral =
    normalizeRootCertificatePemAction(rootCertificatePemLiteral);
  const isStrictCertificateVerificationBoolean = normalizedCertificatePemLiteral !== undefined;

  return new Promise((resolve) => {
    let hasResolvedBoolean = false;
    let activeTlsSocketInstance: transportLayerSecurityModule.TLSSocket | null = null;
    const tcpSocketInstance = new networkModule.Socket();

    const concludeProbeAction = (
      isSuccessfulBoolean: boolean,
      diagnosticMessageLiteral: string,
    ): void => {
      if (hasResolvedBoolean) return;
      hasResolvedBoolean = true;

      const latencyInMillisecondsQuantity = performance.now() - executionStartTimestampNumeric;

      activeTlsSocketInstance?.removeAllListeners();
      activeTlsSocketInstance?.destroy();
      tcpSocketInstance.removeAllListeners();
      tcpSocketInstance.destroy();

      resolve(
        Object.freeze({
          isReachableBoolean: isSuccessfulBoolean,
          latencyInMillisecondsQuantity,
          diagnosticMessageLiteral,
        }),
      );
    };

    const initiateTlsHandshakeAction = (): void => {
      const tlsConnectionOptions = {
        socket: tcpSocketInstance,
        servername: targetHostLiteral,
        ...(isStrictCertificateVerificationBoolean
          ? { ca: normalizedCertificatePemLiteral, rejectUnauthorized: true }
          : { rejectUnauthorized: false }),
      };

      activeTlsSocketInstance = transportLayerSecurityModule.connect(tlsConnectionOptions);

      activeTlsSocketInstance.on('secureConnect', () => {
        const successMessageLiteral = isStrictCertificateVerificationBoolean
          ? 'Handshake SSL/TLS completado con verificación estricta mediante certificado raíz PEM.'
          : 'Handshake SSL/TLS completado exitosamente con PostgreSQL (sin CA PEM fijada).';
        concludeProbeAction(true, successMessageLiteral);
      });

      activeTlsSocketInstance.on('error', (caughtTlsError: Error) => {
        concludeProbeAction(
          false,
          `Fallo en negociación TLS con PostgreSQL: ${caughtTlsError.message}`,
        );
      });
    };

    tcpSocketInstance.setTimeout(MAXIMUM_NETWORK_HANDSHAKE_TIMEOUT_IN_MILLISECONDS_QUANTITY);

    tcpSocketInstance.on('timeout', () => {
      concludeProbeAction(
        false,
        `Tiempo de espera de conexión agotado (${MAXIMUM_NETWORK_HANDSHAKE_TIMEOUT_IN_MILLISECONDS_QUANTITY}ms).`,
      );
    });

    tcpSocketInstance.on('error', (caughtSocketError: Error) => {
      concludeProbeAction(false, caughtSocketError.message);
    });

    tcpSocketInstance.connect(targetPortQuantity, targetHostLiteral, () => {
      if (!isSecureSocketsLayerRequiredBoolean) {
        concludeProbeAction(true, 'Conexión TCP establecida con éxito con el servicio PostgreSQL.');
        return;
      }

      tcpSocketInstance.write(POSTGRESQL_SSL_REQUEST_HEADER_PACKET_BUFFER);

      tcpSocketInstance.once('data', (incomingDataBuffer: Buffer) => {
        const serverResponseByteLiteral = String.fromCharCode(incomingDataBuffer[0] ?? 0);

        if (serverResponseByteLiteral === 'S') {
          initiateTlsHandshakeAction();
          return;
        }

        if (serverResponseByteLiteral === 'N') {
          concludeProbeAction(true, 'PostgreSQL activo (Servidor no configurado para SSL).');
          return;
        }

        concludeProbeAction(false, 'Respuesta no identificada del servicio de base de datos.');
      });
    });
  });
};
