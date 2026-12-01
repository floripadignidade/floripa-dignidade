/**
 * @file libs/modules/identity/src/lib/logic/ValidateAccessIntegrity.ts
 * @section User Management & Identity - Multi-Tenant Access Integrity Guard
 * @description Orquestador de control de acceso perimetral encargado de validar el perfil
 * ciudadano y la solicitud contra contratos Zod, verificar aislamiento organizacional
 * (multi-tenancy) con bypass exclusivo del auditor administrativo y evaluar jerarquía RBAC.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  AccessIntegrityRequestSchema,
  type IAccessIntegrityRequest,
  IDENTITY_ACCESS_ROLES_COLLECTION,
  type IUserIdentity,
  UserIdentitySchema,
} from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { EvaluateIdentityAuthorityHierarchy } from './atomic/EvaluateIdentityAuthorityHierarchy';

const ORCHESTRATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'ACCESS_INTEGRITY_ORCHESTRATOR',
);
const AUDIT_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_MULTI_TENANT_ACCESS_AUDIT');
const CROSS_TENANT_OPERATION_CODE = OperationCodeSchema.parse('CROSS_TENANT_ACCESS_VIOLATION');
const ACCESS_GRANTED_OPERATION_CODE = OperationCodeSchema.parse('ACCESS_GRANTED_NOMINAL');

const maskOpaqueUuidLiteral = (rawIdentifierLiteral: string): string =>
  rawIdentifierLiteral.length >= 12
    ? `${rawIdentifierLiteral.slice(0, 8)}...${rawIdentifierLiteral.slice(-4)}`
    : 'ID_PROTECTED';

/**
 * Valida integralmente el acceso de una identidad a un recurso de una organización específica.
 *
 * @param unvalidatedIdentitySnapshot - Perfil candidato a validar contra `UserIdentitySchema`.
 * @param accessRequestSnapshot - Requisitos de acceso y jurisdicción de destino.
 * @returns {Promise<IUserIdentity>} Perfil validado tras superar aislamiento y RBAC.
 * @throws {ValidationException} Si falla la estructura, jurisdicción o jerarquía RBAC.
 */
export const ValidateAccessIntegrity = async (
  unvalidatedIdentitySnapshot: unknown,
  accessRequestSnapshot: IAccessIntegrityRequest,
): Promise<IUserIdentity> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    accessRequestSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    ORCHESTRATOR_MODULE_IDENTIFIER,
    AUDIT_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IUserIdentity> => {
      const identityValidationResult = UserIdentitySchema.safeParse(unvalidatedIdentitySnapshot);
      const requestValidationResult = AccessIntegrityRequestSchema.safeParse(accessRequestSnapshot);

      if (!identityValidationResult.success || !requestValidationResult.success) {
        const validationException = new ValidationException('ACCESS_REQUEST_DNA_CORRUPTED', {
          identityValidationIssuesCollection: identityValidationResult.error?.flatten(),
          requestValidationIssuesCollection: requestValidationResult.error?.flatten(),
          correlationIdentifier,
        });
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      const authenticatedIdentitySnapshot = identityValidationResult.data;
      const validatedAccessRequest = requestValidationResult.data;
      const activeCorrelationIdentifier = validatedAccessRequest.correlationIdentifier;

      const isAdministrativeAuditorBoolean =
        authenticatedIdentitySnapshot.assignedAuthorityRoleLiteral ===
        IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR;

      const isCorrectJurisdictionBoolean =
        authenticatedIdentitySnapshot.organizationIdentifier ===
        validatedAccessRequest.targetOrganizationIdentifier;

      if (!isAdministrativeAuditorBoolean && !isCorrectJurisdictionBoolean) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: CROSS_TENANT_OPERATION_CODE,
          correlationIdentifier: activeCorrelationIdentifier,
          messageContentLiteral:
            'Bloqueo de seguridad perimetral: Intento de acceso fuera de la jurisdicción permitida.',
          semanticIntentTag: 'SECURITY_BREACH_PREVENTION',
          contextMetadataSnapshot: Object.freeze({
            identityOrganizationIdentifier: authenticatedIdentitySnapshot.organizationIdentifier,
            targetOrganizationIdentifier: validatedAccessRequest.targetOrganizationIdentifier,
          }),
        });

        const tenantException = new ValidationException('INVALID_INSTITUTIONAL_JURISDICTION', {
          correlationIdentifier: activeCorrelationIdentifier,
          identityOrganizationIdentifier: authenticatedIdentitySnapshot.organizationIdentifier,
          targetOrganizationIdentifier: validatedAccessRequest.targetOrganizationIdentifier,
        });
        ReportForensicException(tenantException, activeCorrelationIdentifier);
        throw tenantException;
      }

      const isAuthorizedBoolean = await EvaluateIdentityAuthorityHierarchy(
        {
          activeRoleLiteral: authenticatedIdentitySnapshot.assignedAuthorityRoleLiteral,
          requiredRoleLiteral: validatedAccessRequest.requiredAccessRoleLiteral,
        },
        activeCorrelationIdentifier,
      );

      if (!isAuthorizedBoolean) {
        const authorityException = new ValidationException(
          'INSUFFICIENT_AUTHORITY_FOR_JURISDICTION',
          {
            correlationIdentifier: activeCorrelationIdentifier,
            activeRoleLiteral: authenticatedIdentitySnapshot.assignedAuthorityRoleLiteral,
            requiredRoleLiteral: validatedAccessRequest.requiredAccessRoleLiteral,
          },
        );
        ReportForensicException(authorityException, activeCorrelationIdentifier);
        throw authorityException;
      }

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
        operationCodeLiteral: ACCESS_GRANTED_OPERATION_CODE,
        correlationIdentifier: activeCorrelationIdentifier,
        messageContentLiteral:
          'Autorización institucional y de jurisdicción multi-tenant concedida nominalmente.',
        semanticIntentTag: 'ACCESS_CONTROL_NOMINAL',
        contextMetadataSnapshot: Object.freeze({
          identityMaskLiteral: maskOpaqueUuidLiteral(
            authenticatedIdentitySnapshot.identityIdentifier,
          ),
          organizationIdentifier: authenticatedIdentitySnapshot.organizationIdentifier,
          assignedAuthorityRoleLiteral: authenticatedIdentitySnapshot.assignedAuthorityRoleLiteral,
        }),
      });

      return authenticatedIdentitySnapshot;
    },
  );
};
