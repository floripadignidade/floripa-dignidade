/**
 * @file libs/modules/identity/src/lib/logic/atomic/ManageCitizenLoginAttempts.ts
 * @section User Management & Identity - Citizen Login Attempts & Lockout Manager (Atom)
 * @description Orquesta la actualización persistente de bloqueos temporales por intentos
 * fallidos de inicio de sesión ciudadano (`maxAttempts: 5`, `lockTime: 1_800 s`) sobre
 * `public.citizen_auth_credentials` con telemetría SRE y privacidad LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { IdentityIdentifierSchema } from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GlobalBaseException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  CITIZEN_LOGIN_LOCKOUT_SECONDS_QUANTITY,
  ComputeFailedLoginAttemptTransition,
  EvaluateCitizenAccountLockStatus,
  type ICitizenAccountLockStatus,
} from './EvaluateCitizenLoginLock';
import { TransmitCitizenCredentialAttemptPatch } from './TransmitCitizenCredentialAttemptPatch';

const LOCK_MANAGER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'CITIZEN_LOGIN_ATTEMPT_MANAGER',
);
const LOCKOUT_TRIGGERED_OPERATION_CODE = OperationCodeSchema.parse('CITIZEN_ACCOUNT_LOCKED_OUT');
const ATTEMPT_UPDATED_OPERATION_CODE = OperationCodeSchema.parse('CITIZEN_LOGIN_ATTEMPT_RECORDED');

const RecordAttemptInputSchema = z
  .object({
    citizenIdentifier: IdentityIdentifierSchema,
    outcomeLiteral: z.enum(['SUCCESS', 'FAILURE']),
    currentFailedAttemptsCount: z.number().int().nonnegative().default(0),
    previousLockedUntilTimestampISO: z.string().datetime().nullable().optional(),
    correlationIdentifier: z.string().optional(),
  })
  .readonly();

/** Parámetros de registro persistente tras evaluar credenciales ciudadanas. */
export interface IRecordCitizenLoginAttemptParameters {
  readonly citizenIdentifier: string;
  readonly outcomeLiteral: 'SUCCESS' | 'FAILURE';
  readonly currentFailedAttemptsCount?: number;
  readonly previousLockedUntilTimestampISO?: string | null;
  readonly correlationIdentifier?: string;
}

const maskOpaqueUuidLiteral = (uuidLiteral: string): string =>
  uuidLiteral.length <= 12
    ? '[REDACTED_UUID]'
    : `${uuidLiteral.slice(0, 8)}...${uuidLiteral.slice(-4)}`;

/**
 * Actualiza en `public.citizen_auth_credentials` el contador de intentos fallidos o su reinicio
 * tras autenticación exitosa, emitiendo telemetría SRE sin exponer secretos ni PII.
 *
 * @param parametersSnapshot - Identidad ciudadana, desenlace y estado previo de bloqueo.
 * @returns {Promise<ICitizenAccountLockStatus>} Estado actualizado tras persistir en Supabase.
 * @throws {ValidationException} Si el UUID ciudadano o parámetros incumplen el contrato Zod.
 */
export const RecordCitizenLoginAttemptOutcome = async (
  parametersSnapshot: IRecordCitizenLoginAttemptParameters,
): Promise<ICitizenAccountLockStatus> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot.correlationIdentifier,
  );
  const validationResult = RecordAttemptInputSchema.safeParse(parametersSnapshot);

  if (!validationResult.success) {
    const validationException = new ValidationException('INVALID_LOGIN_ATTEMPT_PARAMETERS', {
      validationIssuesCollection: validationResult.error.flatten(),
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  const validatedInput = validationResult.data;
  const isSuccessOutcomeBoolean = validatedInput.outcomeLiteral === 'SUCCESS';
  const nextTransitionSnapshot = isSuccessOutcomeBoolean
    ? Object.freeze({
        nextFailedAttemptsCount: 0,
        lockedUntilTimestampISO: null,
        shouldTriggerLockoutBoolean: false,
      })
    : ComputeFailedLoginAttemptTransition(
        validatedInput.currentFailedAttemptsCount,
        validatedInput.previousLockedUntilTimestampISO,
      );

  try {
    const environmentVariables = await ValidateEnvironmentContract(correlationIdentifier);

    await TransmitCitizenCredentialAttemptPatch({
      primaryCloudUrlLiteral: environmentVariables.SUPABASE_URL,
      cloudSecurityKeySecret: environmentVariables.SUPABASE_SERVICE_ROLE_KEY,
      citizenIdentifierLiteral: validatedInput.citizenIdentifier,
      ledgerPatchSnapshot: {
        failed_login_attempts_count: nextTransitionSnapshot.nextFailedAttemptsCount,
        locked_until_timestamp_iso: nextTransitionSnapshot.lockedUntilTimestampISO,
      },
      correlationIdentifier,
    });

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: nextTransitionSnapshot.shouldTriggerLockoutBoolean ? 'WARNING' : 'INFO',
      moduleIdentifierLiteral: LOCK_MANAGER_MODULE_IDENTIFIER,
      operationCodeLiteral: nextTransitionSnapshot.shouldTriggerLockoutBoolean
        ? LOCKOUT_TRIGGERED_OPERATION_CODE
        : ATTEMPT_UPDATED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: nextTransitionSnapshot.shouldTriggerLockoutBoolean
        ? `Cuenta ciudadana bloqueada temporalmente (${CITIZEN_LOGIN_LOCKOUT_SECONDS_QUANTITY}s) tras ${nextTransitionSnapshot.nextFailedAttemptsCount} intentos fallidos.`
        : `Estado de intentos de acceso ciudadano actualizado (${validatedInput.outcomeLiteral}).`,
      semanticIntentTag: nextTransitionSnapshot.shouldTriggerLockoutBoolean
        ? 'CITIZEN_ACCOUNT_LOCKED_OUT'
        : 'CITIZEN_LOGIN_ATTEMPT_UPDATED',
      contextMetadataSnapshot: Object.freeze({
        citizenMaskLiteral: maskOpaqueUuidLiteral(validatedInput.citizenIdentifier),
        outcomeLiteral: validatedInput.outcomeLiteral,
        failedLoginAttemptsCount: nextTransitionSnapshot.nextFailedAttemptsCount,
        isAccountLockedBoolean: nextTransitionSnapshot.shouldTriggerLockoutBoolean,
      }),
    });

    return EvaluateCitizenAccountLockStatus(nextTransitionSnapshot.lockedUntilTimestampISO);
  } catch (caughtError: unknown) {
    if (caughtError instanceof GlobalBaseException) {
      ReportForensicException(caughtError, correlationIdentifier);
    }
    throw caughtError;
  }
};
