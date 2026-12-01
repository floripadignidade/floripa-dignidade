/**
 * @file libs/core/environment-validator/src/lib/logic/ValidateEnvironmentContract.ts
 * @section Environment Logic - Infrastructure Integrity Guardian Orchestrator
 * @description Orquestador de validación proactiva y preventiva (Fail-Fast). Garantiza que el
 * contrato de configuración de infraestructura sea 100% íntegro antes de autorizar el arranque
 * de la aplicación en Next.js 16 (App Router) o Payload CMS.
 * Implementa medición de latencia física, correlación unificada y despacho de telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Operabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { EnvironmentSchema, type IEnvironmentVariables } from '../schemas/Environment.schema';
import { GatherEnvironmentMetadata } from './GatherEnvironmentMetadata';
import { ReportEnvironmentIntegrityViolation } from './atomic/ReportEnvironmentIntegrityViolation';

const ENVIRONMENT_VALIDATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'ENVIRONMENT_INFRASTRUCTURE_VALIDATOR',
);
const AUDIT_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_ENVIRONMENT_AUDIT_TRANSACTION');
const VERIFIED_OPERATION_CODE = OperationCodeSchema.parse('ENVIRONMENT_VERIFIED_SUCCESSFULLY');

const resolveCognitiveProvidersAvailabilityAction = (
  environmentSnapshot: IEnvironmentVariables,
): {
  readonly isGoogleGeminiConfiguredBoolean: boolean;
  readonly isHuggingFaceConfiguredBoolean: boolean;
} => ({
  isGoogleGeminiConfiguredBoolean:
    typeof environmentSnapshot.GOOGLE_GEMINI_API_KEY === 'string' &&
    environmentSnapshot.GOOGLE_GEMINI_API_KEY.trim().length > 0,
  isHuggingFaceConfiguredBoolean:
    typeof environmentSnapshot.HUGGING_FACE_API_TOKEN === 'string' &&
    typeof environmentSnapshot.HUGGING_FACE_MODEL_URL === 'string' &&
    environmentSnapshot.HUGGING_FACE_API_TOKEN.trim().length > 0 &&
    environmentSnapshot.HUGGING_FACE_MODEL_URL.trim().length > 0,
});

/**
 * Realiza una auditoría exhaustiva del contrato de secretos de infraestructura del sistema.
 * Implementa el patrón Fail-Fast: si el entorno carece de credenciales obligatorias o viola
 * las restricciones de formato (Zod), el sistema aborta el arranque emitiendo una alerta crítica.
 *
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para enlazar trazas padre.
 * @returns {Promise<IEnvironmentVariables>} Contrato de infraestructura validado y tipado nominalmente.
 * @throws {InternalSystemException} Si se detecta corrupción o ausencia de secretos obligatorios.
 */
export const ValidateEnvironmentContract = async (
  correlationIdentifierFallback?: string,
): Promise<IEnvironmentVariables> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return TraceExecutionTime(
    ENVIRONMENT_VALIDATOR_IDENTIFIER,
    AUDIT_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IEnvironmentVariables> => {
      const rawEnvironmentMetadataSnapshot = GatherEnvironmentMetadata(correlationIdentifier);
      const environmentValidationResult = EnvironmentSchema.safeParse(
        rawEnvironmentMetadataSnapshot,
      );

      if (!environmentValidationResult.success) {
        return ReportEnvironmentIntegrityViolation(
          environmentValidationResult.error,
          correlationIdentifier,
        );
      }

      const validatedEnvironmentDataSnapshot: IEnvironmentVariables =
        environmentValidationResult.data;

      const { isGoogleGeminiConfiguredBoolean, isHuggingFaceConfiguredBoolean } =
        resolveCognitiveProvidersAvailabilityAction(validatedEnvironmentDataSnapshot);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: ENVIRONMENT_VALIDATOR_IDENTIFIER,
        operationCodeLiteral: VERIFIED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'ENVIRONMENT.LOGS.VERIFICATION_SUCCESS',
        semanticIntentTag: 'INFRASTRUCTURE_VERIFICATION_NOMINAL',
        contextMetadataSnapshot: Object.freeze({
          isGoogleGeminiConfiguredBoolean,
          isHuggingFaceConfiguredBoolean,
          executionEnvironmentLiteral: validatedEnvironmentDataSnapshot.NODE_ENV,
          storageBucketLiteral: validatedEnvironmentDataSnapshot.S3_BUCKET,
          storageRegionLiteral: validatedEnvironmentDataSnapshot.S3_REGION,
        }),
      });

      return validatedEnvironmentDataSnapshot;
    },
  );
};
