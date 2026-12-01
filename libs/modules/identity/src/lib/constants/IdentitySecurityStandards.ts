/**
 * @file libs/modules/identity/src/lib/constants/IdentitySecurityStandards.ts
 * @section User Management & Identity - Security Infrastructure Standards
 * @description Única Fuente de Verdad (SSOT) para la configuración base de políticas
 * de credenciales, sesiones, protección contra fuerza bruta y MFA del ecosistema.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IdentitySecurityStandardsSchema,
  type IIdentitySecurityStandards,
} from '@floripa-dignidade/contracts';

/**
 * @name IDENTITY_SECURITY_STANDARDS
 * @description Instancia inmutable de los estándares de seguridad institucionales.
 */
export const IDENTITY_SECURITY_STANDARDS: IIdentitySecurityStandards = Object.freeze(
  IdentitySecurityStandardsSchema.parse({
    credentialPolicy: {
      minimumPasswordLengthQuantity: 12,
      minimumPasswordStrengthLevelNumeric: 4,
      requiresSpecialCharactersBoolean: true,
      passwordExpirationDaysDuration: 90,
    },
    sessionManagement: {
      accessTokenExpirationMinutesDuration: 15,
      refreshTokenExpirationDaysDuration: 7,
      absoluteSessionTimeoutMinutesDuration: 1440,
      idleInactivityTimeoutMinutesDuration: 60,
      isConcurrentSessionAllowedBoolean: false,
    },
    accessProtection: {
      maximumLoginAttemptsQuantity: 5,
      lockoutCoolDownMinutesDuration: 30,
      isIpReputationCheckEnabledBoolean: true,
    },
    multiFactorAuthentication: {
      isMandatoryForAdministrativeRolesBoolean: true,
      isMandatoryForStandardRolesBoolean: false,
      allowedMfaMethodsCollection: ['TOTP', 'WEB_AUTHN'],
    },
  }),
);
