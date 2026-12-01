/**
 * @file libs/modules/identity/src/lib/logic/atomic/VerifyPortalSessionToken.ts
 * @section User Management & Identity - Portal Session Token Verifier (Atom)
 * @description Verifica criptográficamente (HMAC-SHA256 en tiempo constante vía Web Crypto)
 * y valida contra Zod un token de sesión del portal. Aplica política estricta Fail-Closed
 * ante tokens ausentes, adulterados o expirados y emite telemetría SRE sin PII.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPortalSessionSnapshot } from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  BuildVerifiedPortalSessionSnapshotAction,
  ParseAndVerifyPortalClaimsAction,
} from './PortalSessionTokenVerificationHelpers';

const VERIFIER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('PORTAL_SESSION_TOKEN_VERIFIER');
const TOKEN_REJECTED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_SESSION_TOKEN_REJECTED');

/**
 * @interface IVerifyPortalSessionTokenOptions
 * @description Opciones extensibles para inyección de secreto en pruebas y correlación SRE.
 */
export interface IVerifyPortalSessionTokenOptions {
  readonly signingSecretOverride?: string;
  readonly correlationIdentifier?: string;
}

const emitTokenRejectionSignalAction = (
  rejectionReasonLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: VERIFIER_MODULE_IDENTIFIER,
    operationCodeLiteral: TOKEN_REJECTED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Token de sesión rechazado (Fail-Closed): [${rejectionReasonLiteral}].`,
    semanticIntentTag: 'PORTAL_SESSION_VERIFICATION_REJECTED',
    contextMetadataSnapshot: Object.freeze({ rejectionReasonLiteral }),
  });
};

const resolveSigningSecretAction = async (signingSecretOverride?: string): Promise<string> => {
  if (signingSecretOverride !== undefined) {
    return signingSecretOverride;
  }

  const environmentSnapshot = await ValidateEnvironmentContract();
  return environmentSnapshot.PAYLOAD_SECRET;
};

/**
 * Verifica un token de cookie del portal ciudadano. Retorna `null` ante cualquier fallo (Fail-Closed).
 *
 * @param rawTokenLiteral - Valor crudo leído desde la cookie `HttpOnly` del solicitante.
 * @param optionsSnapshot - Secreto opcional para testing y correlación distribuida.
 * @returns {Promise<IPortalSessionSnapshot | null>} Snapshot autenticado o `null`.
 */
export const VerifyPortalSessionToken = async (
  rawTokenLiteral: string | null | undefined,
  optionsSnapshot: IVerifyPortalSessionTokenOptions = {},
): Promise<IPortalSessionSnapshot | null> => {
  if (!rawTokenLiteral || rawTokenLiteral.trim().length === 0) {
    return null;
  }

  const correlationIdentifier = ResolveCorrelationIdentifier(optionsSnapshot.correlationIdentifier);

  try {
    const resolvedSigningSecretLiteral = await resolveSigningSecretAction(
      optionsSnapshot.signingSecretOverride,
    );
    const currentEpochSecondsNumeric = Math.floor(Date.now() / 1000);
    const verificationOutcome = await ParseAndVerifyPortalClaimsAction(
      rawTokenLiteral,
      resolvedSigningSecretLiteral,
      currentEpochSecondsNumeric,
    );

    if (!verificationOutcome.isValidBoolean) {
      emitTokenRejectionSignalAction(verificationOutcome.reasonLiteral, correlationIdentifier);
      return null;
    }

    return BuildVerifiedPortalSessionSnapshotAction(
      verificationOutcome.claimsSnapshot,
      currentEpochSecondsNumeric,
      correlationIdentifier,
    );
  } catch {
    emitTokenRejectionSignalAction('SESSION_VERIFICATION_RUNTIME_FAULT', correlationIdentifier);
    return null;
  }
};
