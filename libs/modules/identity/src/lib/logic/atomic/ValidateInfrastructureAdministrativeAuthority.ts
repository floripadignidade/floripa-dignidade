/**
 * @file libs/modules/identity/src/lib/logic/atomic/ValidateInfrastructureAdministrativeAuthority.ts
 * @section User Management and Identity - Administrative Authority Validator (Atom)
 * @description Valida de forma 100% isomórfica (Web Crypto API) la activación de
 * privilegios administrativos de infraestructura mediante comparación HMAC-SHA256 en
 * tiempo constante (`crypto.subtle.verify`), mitigando ataques de temporización.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type IValidateAdministrativeAuthorityParameters,
  ValidateAdministrativeAuthoritySchema,
} from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GlobalBaseException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  type SeverityLevel,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { CopyBytesToExactArrayBuffer } from './PortalSessionCryptoPrimitives';

const SECURITY_GUARD_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'INFRASTRUCTURE_ADMIN_GATEKEEPER',
);
const CHALLENGE_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_ADMIN_CHALLENGE_VALIDATION',
);
const TOKEN_MALFORMED_OPERATION_CODE = OperationCodeSchema.parse('ADMIN_SECURITY_TOKEN_MALFORMED');
const BYPASS_REJECTED_OPERATION_CODE = OperationCodeSchema.parse('ADMIN_BYPASS_ATTEMPT_REJECTED');
const AUTHORITY_ACTIVATED_OPERATION_CODE = OperationCodeSchema.parse('ADMIN_AUTHORITY_ACTIVATED');
const CRYPTOGRAPHIC_FAULT_OPERATION_CODE = OperationCodeSchema.parse('CRYPTOGRAPHIC_PROCESS_FAULT');
const UTF8_TEXT_ENCODER = new TextEncoder();

const emitAdministrativeSignalAction = (
  severityLevelLiteral: SeverityLevel,
  operationCodeLiteral: ReturnType<typeof OperationCodeSchema.parse>,
  correlationIdentifier: CorrelationIdentifier,
  messageContentLiteral: string,
  semanticIntentTag: string,
  contextMetadataSnapshot?: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral,
    moduleIdentifierLiteral: SECURITY_GUARD_MODULE_IDENTIFIER,
    operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral,
    semanticIntentTag,
    ...(contextMetadataSnapshot !== undefined && {
      contextMetadataSnapshot: Object.freeze({ ...contextMetadataSnapshot }),
    }),
  });
};

const verifyChallengeWithWebCryptoAction = async (
  cryptographicSaltSecret: string,
  challengeTokenLiteral: string,
  masterTokenSecret: string,
): Promise<boolean> => {
  const hmacKey = await globalThis.crypto.subtle.importKey(
    'raw',
    CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(cryptographicSaltSecret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );

  const challengeDigestBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    hmacKey,
    CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(challengeTokenLiteral)),
  );

  return await globalThis.crypto.subtle.verify(
    'HMAC',
    hmacKey,
    challengeDigestBuffer,
    CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(masterTokenSecret)),
  );
};

/**
 * Evalúa si el token administrativo coincide en tiempo constante con `EMERGENCY_SECURITY_TOKEN`.
 *
 * @param parametersSnapshot - Token de desafío suministrado para verificación.
 * @param correlationIdentifierFallback - UUID v4 opcional para trazabilidad distribuida.
 * @returns {Promise<boolean>} Verdadero si la firma HMAC-SHA256 coincide exactamente.
 * @throws {ValidationException} Si el token incumple la entropía mínima (`>= 32` chars).
 * @throws {GlobalBaseException} Si falla la resolución de variables en `ValidateEnvironmentContract`.
 */
export const ValidateInfrastructureAdministrativeAuthority = async (
  parametersSnapshot: IValidateAdministrativeAuthorityParameters,
  correlationIdentifierFallback?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    SECURITY_GUARD_MODULE_IDENTIFIER,
    CHALLENGE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const validationResult = ValidateAdministrativeAuthoritySchema.safeParse(parametersSnapshot);

      if (!validationResult.success) {
        const validationIssuesCollection = validationResult.error.flatten();
        emitAdministrativeSignalAction(
          'WARNING',
          TOKEN_MALFORMED_OPERATION_CODE,
          correlationIdentifier,
          'Desafío administrativo rechazado por incumplir la entropía mínima requerida.',
          'SECURITY_TOKEN_FORMAT_VIOLATION',
          { validationIssuesCollection },
        );

        const validationException = new ValidationException('ADMIN_SECURITY_TOKEN_MALFORMED', {
          validationIssuesCollection,
          correlationIdentifier,
        });
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      const {
        PAYLOAD_SECRET: cryptographicSaltSecret,
        EMERGENCY_SECURITY_TOKEN: administrativeMasterTokenSecret,
      } = await ValidateEnvironmentContract(correlationIdentifier);

      try {
        const isIdentityLegitimateBoolean = await verifyChallengeWithWebCryptoAction(
          cryptographicSaltSecret,
          validationResult.data.administrativeSecurityTokenLiteral,
          administrativeMasterTokenSecret,
        );

        if (!isIdentityLegitimateBoolean) {
          emitAdministrativeSignalAction(
            'CRITICAL',
            BYPASS_REJECTED_OPERATION_CODE,
            correlationIdentifier,
            'ALERTA: Intento fallido de activación de autoridad administrativa.',
            'SECURITY_THREAT_DETECTION',
            { threatLevelLiteral: 'HIGH_ALERT' },
          );
          return false;
        }

        emitAdministrativeSignalAction(
          'WARNING',
          AUTHORITY_ACTIVATED_OPERATION_CODE,
          correlationIdentifier,
          'Autoridad administrativa de infraestructura activada exitosamente.',
          'PRIVILEGE_ESCALATION_EVENT',
        );
        return true;
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) throw caughtExecutionError;
        const errorTraceLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        emitAdministrativeSignalAction(
          'ERROR',
          CRYPTOGRAPHIC_FAULT_OPERATION_CODE,
          correlationIdentifier,
          'Fallo técnico durante el proceso de verificación criptográfica.',
          'SECURITY_CRYPTOGRAPHIC_PROCESS_FAULT',
          { errorTraceLiteral },
        );
        return false;
      }
    },
  );
};
