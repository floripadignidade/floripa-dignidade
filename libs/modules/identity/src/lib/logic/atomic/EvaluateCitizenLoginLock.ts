/**
 * @file libs/modules/identity/src/lib/logic/atomic/EvaluateCitizenLoginLock.ts
 * @section User Management & Identity - Citizen Lockout Policy Evaluator (Atom)
 * @description Funciones puras para verificar vigencia de bloqueos temporales y calcular
 * transiciones de intentos fallidos (`maxAttempts: 5`, `lockTime: 1_800 s`) conforme a
 * `IDENTITY_SECURITY_STANDARDS.accessProtection`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { IDENTITY_SECURITY_STANDARDS } from '../../constants/IdentitySecurityStandards';

/** Ventana estándar de bloqueo temporal en segundos (30 minutos = 1800 segundos). */
export const CITIZEN_LOGIN_LOCKOUT_SECONDS_QUANTITY =
  IDENTITY_SECURITY_STANDARDS.accessProtection.lockoutCoolDownMinutesDuration * 60;

/** Máximo de intentos fallidos consecutivos antes de activar el bloqueo temporal. */
export const MAXIMUM_CITIZEN_LOGIN_ATTEMPTS_QUANTITY =
  IDENTITY_SECURITY_STANDARDS.accessProtection.maximumLoginAttemptsQuantity;

/** Estado evaluado de bloqueo temporal de una cuenta ciudadana. */
export interface ICitizenAccountLockStatus {
  readonly isAccountLockedBoolean: boolean;
  readonly remainingLockDurationInSecondsQuantity: number;
  readonly lockedUntilTimestampISO: string | null;
}

/** Transición calculada ante un intento fallido de autenticación. */
export interface IFailedLoginTransitionResult {
  readonly nextFailedAttemptsCount: number;
  readonly lockedUntilTimestampISO: string | null;
  readonly shouldTriggerLockoutBoolean: boolean;
}

/**
 * Evalúa de forma pura si la cuenta ciudadana permanece dentro de una ventana de bloqueo activa.
 *
 * @param lockedUntilTimestampISO - Marca temporal ISO de desbloqueo almacenada en PostgreSQL.
 * @param currentEpochMillisecondsNumeric - Época actual opcional para pruebas deterministas.
 * @returns {ICitizenAccountLockStatus} Estado de bloqueo y segundos restantes.
 */
export const EvaluateCitizenAccountLockStatus = (
  lockedUntilTimestampISO: string | null | undefined,
  currentEpochMillisecondsNumeric: number = Date.now(),
): ICitizenAccountLockStatus => {
  if (!lockedUntilTimestampISO) {
    return Object.freeze({
      isAccountLockedBoolean: false,
      remainingLockDurationInSecondsQuantity: 0,
      lockedUntilTimestampISO: null,
    });
  }

  const lockedUntilEpochNumeric = Date.parse(lockedUntilTimestampISO);
  if (
    Number.isNaN(lockedUntilEpochNumeric) ||
    lockedUntilEpochNumeric <= currentEpochMillisecondsNumeric
  ) {
    return Object.freeze({
      isAccountLockedBoolean: false,
      remainingLockDurationInSecondsQuantity: 0,
      lockedUntilTimestampISO: null,
    });
  }

  const remainingSecondsQuantity = Math.ceil(
    (lockedUntilEpochNumeric - currentEpochMillisecondsNumeric) / 1000,
  );

  return Object.freeze({
    isAccountLockedBoolean: true,
    remainingLockDurationInSecondsQuantity: remainingSecondsQuantity,
    lockedUntilTimestampISO,
  });
};

/**
 * Calcula de forma pura el nuevo contador de fallos y fecha de bloqueo ante una credencial inválida.
 * Si existía un bloqueo previo ya expirado, reinicia el ciclo desde `0` antes de incrementar.
 *
 * @param currentFailedAttemptsCount - Contador actual persistido en base de datos.
 * @param previousLockedUntilTimestampISO - Marca previa de bloqueo temporal si existía.
 * @param currentEpochMillisecondsNumeric - Época actual opcional para determinismo en pruebas.
 * @returns {IFailedLoginTransitionResult} Nuevo contador y ventana de bloqueo de 1800 segundos.
 */
export const ComputeFailedLoginAttemptTransition = (
  currentFailedAttemptsCount: number,
  previousLockedUntilTimestampISO?: string | null,
  currentEpochMillisecondsNumeric: number = Date.now(),
): IFailedLoginTransitionResult => {
  const priorLockStatus = EvaluateCitizenAccountLockStatus(
    previousLockedUntilTimestampISO,
    currentEpochMillisecondsNumeric,
  );
  const hasExpiredPriorLockBoolean =
    Boolean(previousLockedUntilTimestampISO) && !priorLockStatus.isAccountLockedBoolean;

  const effectiveBaseAttemptsQuantity = hasExpiredPriorLockBoolean
    ? 0
    : Math.max(0, Math.trunc(currentFailedAttemptsCount));

  const nextFailedAttemptsCount = effectiveBaseAttemptsQuantity + 1;
  const shouldTriggerLockoutBoolean =
    nextFailedAttemptsCount >= MAXIMUM_CITIZEN_LOGIN_ATTEMPTS_QUANTITY;

  const lockedUntilTimestampISO = shouldTriggerLockoutBoolean
    ? new Date(
        currentEpochMillisecondsNumeric + CITIZEN_LOGIN_LOCKOUT_SECONDS_QUANTITY * 1000,
      ).toISOString()
    : null;

  return Object.freeze({
    nextFailedAttemptsCount,
    lockedUntilTimestampISO,
    shouldTriggerLockoutBoolean,
  });
};
