/**
 * @file libs/modules/identity/src/lib/logic/atomic/EvaluateIdentityAuthorityHierarchy.ts
 * @section User Management & Identity - Authority Hierarchy Evaluator (Atom)
 * @description Átomo encargado de determinar si un rol institucional posee autoridad
 * suficiente comparando su peso ordinal (`0..100`) contra el nivel requerido, con bypass
 * para roles de auditoría/gestión global y trazabilidad propagada SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Seguridad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EvaluateIdentityAuthoritySchema,
  IDENTITY_ACCESS_ROLES_COLLECTION,
  type IEvaluateIdentityAuthorityParameters,
  type UserAccessRole,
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

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('IDENTITY_HIERARCHY_EVALUATOR_ATOM');
const TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_AUTHORITY_HIERARCHY_EVALUATION');
const COMPLETED_OPERATION_CODE = OperationCodeSchema.parse('AUTHORITY_EVALUATION_COMPLETED');

const ROLE_AUTHORITY_WEIGHTS_MAPPING: Readonly<Record<UserAccessRole, number>> = Object.freeze({
  INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR: 100,
  PLATFORM_GLOBAL_MANAGER: 90,
  ORGANIZATION_ADMINISTRATOR: 80,
  ORGANIZATION_OPERATOR: 70,
  IDENTITY_REGISTERED: 20,
  IDENTITY_ANONYMOUS: 0,
});

/**
 * Evalúa si el rol activo posee autoridad igual o superior al nivel exigido.
 *
 * @param parametersSnapshot - Rol activo y rol mínimo requerido.
 * @param correlationIdentifierFallback - UUID v4 opcional para enlazar trazabilidad.
 * @returns {Promise<boolean>} Verdadero si el acceso es legítimo por peso o bypass global.
 * @throws {ValidationException} Si los parámetros incumplen `EvaluateIdentityAuthoritySchema`.
 */
export const EvaluateIdentityAuthorityHierarchy = async (
  parametersSnapshot: IEvaluateIdentityAuthorityParameters,
  correlationIdentifierFallback?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    ATOM_MODULE_IDENTIFIER,
    TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const validationResult = EvaluateIdentityAuthoritySchema.safeParse(parametersSnapshot);

      if (!validationResult.success) {
        const validationException = new ValidationException(
          'AUTHORITY_HIERARCHY_CONTRACT_VIOLATION',
          {
            validationIssuesCollection: validationResult.error.flatten(),
            correlationIdentifier,
          },
        );
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      const { activeRoleLiteral, requiredRoleLiteral } = validationResult.data;

      const hasAdministrativeBypassBoolean =
        activeRoleLiteral ===
          IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR ||
        activeRoleLiteral === IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER;

      if (hasAdministrativeBypassBoolean) {
        return true;
      }

      const activeAuthorityWeightNumeric = ROLE_AUTHORITY_WEIGHTS_MAPPING[activeRoleLiteral] ?? 0;
      const requiredAuthorityWeightNumeric =
        ROLE_AUTHORITY_WEIGHTS_MAPPING[requiredRoleLiteral] ?? 0;
      const isAuthorizedBoolean = activeAuthorityWeightNumeric >= requiredAuthorityWeightNumeric;

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: isAuthorizedBoolean ? 'INFO' : 'WARNING',
        moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
        operationCodeLiteral: COMPLETED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Evaluación de acceso institucional finalizada. Resultado: [${isAuthorizedBoolean}].`,
        semanticIntentTag: 'AUTHORIZATION_GATE_DECISION',
        contextMetadataSnapshot: Object.freeze({
          activeRoleLiteral,
          requiredRoleLiteral,
          isAuthorizedBoolean,
          activeAuthorityWeightNumeric,
          requiredAuthorityWeightNumeric,
        }),
      });

      return isAuthorizedBoolean;
    },
  );
};
