/**
 * @file libs/modules/identity/src/lib/logic/atomic/CalculateIdentityAuthority.ts
 * @section User Management and Identity - Authority Calculator (Atom)
 * @description Orquestador de cálculo para el coeficiente de autoridad institucional (`0.1..1.0`)
 * cruzando proveedor de origen, verificación documental y antigüedad, con enmascaramiento LGPD
 * de identificadores UUID en trazas y reporte forense único.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IdentityAuthorityAuditSchema,
  IdentityAuthorityResultSchema,
  type IIdentityAuthorityAuditParameters,
  type IIdentityAuthorityResult,
} from '@floripa-dignidade/contracts';
import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { AUTHORITY_WEIGHT_GROUND_TRUTH } from '../../constants/AuthorityWeightGroundTruth';
import { CalculateIdentitySeniorityBonus } from './CalculateIdentitySeniorityBonus';
import { MapIdentityAuthorityBonuses } from './MapIdentityAuthorityBonuses';

const ORCHESTRATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'IDENTITY_AUTHORITY_CALCULATOR_ORCHESTRATOR',
);
const COMPUTATION_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_AUTHORITY_WEIGHT_COMPUTATION',
);
const COMPUTATION_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse(
  'AUTHORITY_COMPUTATION_SUCCESS',
);
const PRECISION_ROUNDING_FACTOR_NUMERIC = 10000;

const maskOpaqueUuidLiteral = (rawIdentifierLiteral: string): string =>
  rawIdentifierLiteral.length >= 12
    ? `${rawIdentifierLiteral.slice(0, 8)}...${rawIdentifierLiteral.slice(-4)}`
    : 'ID_PROTECTED';

const computeNormalizedAuthorityCoefficientNumeric = (
  rawAccumulatedScoreNumeric: number,
): number => {
  const roundedScoreNumeric =
    Math.round(rawAccumulatedScoreNumeric * PRECISION_ROUNDING_FACTOR_NUMERIC) /
    PRECISION_ROUNDING_FACTOR_NUMERIC;

  return Math.min(
    Math.max(
      roundedScoreNumeric,
      AUTHORITY_WEIGHT_GROUND_TRUTH.BASE_ANONYMOUS_TRUST_WEIGHT_NUMERIC,
    ),
    AUTHORITY_WEIGHT_GROUND_TRUTH.MAXIMUM_AUTHORITY_THRESHOLD_NUMERIC,
  );
};

const handleAuthorityComputationErrorAction = (
  caughtExecutionError: unknown,
  parametersSnapshot: IIdentityAuthorityAuditParameters,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const normalizedException = new InternalSystemException('AUTHORITY_ENGINE_CRITICAL_FAULT', {
    originalErrorLiteral:
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError),
    correlationIdentifier,
    targetIdentityMaskLiteral: parametersSnapshot?.identityIdentifier
      ? maskOpaqueUuidLiteral(parametersSnapshot.identityIdentifier)
      : 'UNKNOWN_IDENTITY',
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Ejecuta el cálculo integral del coeficiente de autoridad institucional de una identidad.
 *
 * @param parametersSnapshot - Datos validados de origen, verificación legal y activación.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para propagar correlación.
 * @returns {Promise<IIdentityAuthorityResult>} Resultado certificado e inmutable entre `0.1` y `1.0`.
 * @throws {ValidationException} Si los parámetros incumplen `IdentityAuthorityAuditSchema`.
 * @throws {InternalSystemException} Si ocurre un fallo inesperado durante el cálculo.
 */
export const CalculateIdentityAuthority = async (
  parametersSnapshot: IIdentityAuthorityAuditParameters,
  correlationIdentifierFallback?: string,
): Promise<IIdentityAuthorityResult> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    ORCHESTRATOR_MODULE_IDENTIFIER,
    COMPUTATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IIdentityAuthorityResult> => {
      try {
        const parametersValidationResult =
          IdentityAuthorityAuditSchema.safeParse(parametersSnapshot);

        if (!parametersValidationResult.success) {
          const validationException = new ValidationException('AUTHORITY_AUDIT_DNA_CORRUPTED', {
            validationIssuesCollection: parametersValidationResult.error.flatten(),
            correlationIdentifier,
          });
          ReportForensicException(validationException, correlationIdentifier);
          throw validationException;
        }

        const validatedIdentitySnapshot = parametersValidationResult.data;
        const providerAndLegalBonusNumeric = MapIdentityAuthorityBonuses({
          socialProviderIdentifier: validatedIdentitySnapshot.socialProviderIdentifier,
          isIdentityLegallyVerifiedBoolean:
            validatedIdentitySnapshot.isIdentityLegallyVerifiedBoolean,
        });
        const { seniorityBonusNumeric, daysSinceActivationQuantity } =
          CalculateIdentitySeniorityBonus(validatedIdentitySnapshot.occurrenceTimestampISO);

        const authorityCoefficientNumeric = computeNormalizedAuthorityCoefficientNumeric(
          AUTHORITY_WEIGHT_GROUND_TRUTH.BASE_ANONYMOUS_TRUST_WEIGHT_NUMERIC +
            providerAndLegalBonusNumeric +
            seniorityBonusNumeric,
        );

        const purifiedAuthorityResultSnapshot = IdentityAuthorityResultSchema.parse({
          authorityCoefficientNumeric,
          daysSinceActivationQuantity,
          isVerifiedHumanBoolean: validatedIdentitySnapshot.isIdentityLegallyVerifiedBoolean,
        });

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: COMPUTATION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Cálculo de autoridad institucional finalizado de forma nominal.',
          semanticIntentTag: 'IDENTITY_TRUST_CALCULATION',
          contextMetadataSnapshot: Object.freeze({
            identityMaskLiteral: maskOpaqueUuidLiteral(
              validatedIdentitySnapshot.identityIdentifier,
            ),
            finalScoreNumeric: authorityCoefficientNumeric,
            daysActiveQuantity: daysSinceActivationQuantity,
          }),
        });

        return Object.freeze(purifiedAuthorityResultSnapshot);
      } catch (caughtExecutionError: unknown) {
        throw handleAuthorityComputationErrorAction(
          caughtExecutionError,
          parametersSnapshot,
          correlationIdentifier,
        );
      }
    },
  );
};
