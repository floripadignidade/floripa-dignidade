/**
 * @file libs/engines/health-analysis/src/lib/logic/BrainOrchestrator.ts
 * @section Cognitive Logic - Cognitive Reasoning Orchestrator
 * @description Orquestador central encargado de coordinar la inferencia predictiva
 * y preventiva de salud del sistema. Valida el contrato de entrada con Zod, propaga
 * opciones y formato JSON hacia el ejecutor con failover automático (`ExecuteInferenceWithFailover`)
 * y emite trazabilidad SRE sin duplicar reportes forenses.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  AIProviderSchema,
  type IInferenceResponse,
  type TAIProvider,
} from '../schemas/Inference.schema';
import { type IInferenceRequest, InferenceRequestSchema } from '../schemas/InferenceRequest.schema';
import { EmitBrainReasoningTelemetry } from './atomic/EmitBrainReasoningTelemetry';
import { ExecuteInferenceWithFailover } from './atomic/ExecuteInferenceWithFailover';
import { NormalizeBrainOrchestrationError } from './atomic/NormalizeBrainOrchestrationError';
import { type IInferenceExecutionOptions } from './IntelligenceProviderFactory';

const REASONING_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'COGNITIVE_REASONING_ORCHESTRATOR',
);

const validateRequestContract = (
  unvalidatedRequestSnapshot: unknown,
  correlationIdentifier: CorrelationIdentifier,
): IInferenceRequest => {
  const requestValidationResult = InferenceRequestSchema.safeParse(unvalidatedRequestSnapshot);

  if (!requestValidationResult.success) {
    throw new ValidationException('ADN_DE_SOLICITUD_COGNITIVA_CORRUPTO', {
      structuralIssuesCollection: requestValidationResult.error.flatten(),
      correlationIdentifier,
    });
  }

  return requestValidationResult.data;
};

const validateProviderContract = (
  targetAiProviderLiteral: unknown,
  correlationIdentifier: CorrelationIdentifier,
): TAIProvider => {
  const providerValidationResult = AIProviderSchema.safeParse(targetAiProviderLiteral);

  if (!providerValidationResult.success) {
    const validationException = new ValidationException('PROVEEDOR_COGNITIVO_NO_AUTORIZADO', {
      attemptedProviderLiteral: targetAiProviderLiteral,
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return providerValidationResult.data;
};

const pickOptionField = <TValue>(
  explicitValue: TValue | undefined,
  requestValue: TValue | undefined,
): TValue | undefined => explicitValue ?? requestValue;

const buildMergedExecutionOptions = (
  validatedRequestSnapshot: IInferenceRequest,
  correlationIdentifier: CorrelationIdentifier,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): IInferenceExecutionOptions => {
  const preferredModelIdentifier = pickOptionField(
    executionOptionsSnapshot?.preferredModelIdentifier,
    validatedRequestSnapshot.preferredModelIdentifier,
  );
  const systemInstructionPromptLiteral = pickOptionField(
    executionOptionsSnapshot?.systemInstructionPromptLiteral,
    validatedRequestSnapshot.systemInstructionPromptLiteral,
  );
  const responseMimeTypeLiteral = pickOptionField(
    executionOptionsSnapshot?.responseMimeTypeLiteral,
    validatedRequestSnapshot.responseMimeTypeLiteral,
  );
  const localeIdentifier = pickOptionField(
    executionOptionsSnapshot?.localeIdentifier,
    validatedRequestSnapshot.localeIdentifier,
  );

  return {
    ...executionOptionsSnapshot,
    correlationIdentifier,
    ...(preferredModelIdentifier !== undefined && { preferredModelIdentifier }),
    ...(systemInstructionPromptLiteral !== undefined && { systemInstructionPromptLiteral }),
    ...(responseMimeTypeLiteral !== undefined && { responseMimeTypeLiteral }),
    ...(localeIdentifier !== undefined && { localeIdentifier }),
  };
};

/**
 * Ejecuta una sesión de razonamiento cognitivo con conmutación automática entre proveedores.
 *
 * @param unvalidatedRequestSnapshot - Solicitud estructurada (`healthContextSnapshot`, `analysisScopeTagsCollection`).
 * @param targetAiProviderLiteral - Proveedor primario de inferencia (por defecto `'HUGGING_FACE'`).
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para trazabilidad distribuida.
 * @param executionOptionsSnapshot - Opciones opcionales de modelo, formato JSON, idioma y failover.
 * @returns {Promise<IInferenceResponse>} Directiva de salud validada, sellada e inmutable.
 * @throws {ValidationException} Si los parámetros o la solicitud incumplen los contratos Zod.
 * @throws {InternalSystemException} Si los proveedores fallan o producen una respuesta corrupta.
 */
export const BrainOrchestrator = async (
  unvalidatedRequestSnapshot: unknown,
  targetAiProviderLiteral: TAIProvider = 'HUGGING_FACE',
  correlationIdentifierFallback?: string,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): Promise<IInferenceResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    executionOptionsSnapshot?.correlationIdentifier ?? correlationIdentifierFallback,
  );

  const validatedProviderLiteral = validateProviderContract(
    targetAiProviderLiteral,
    correlationIdentifier,
  );

  const executionOperationCode: OperationCode = OperationCodeSchema.parse(
    `EXECUTE_COGNITIVE_REASONING_VIA_${validatedProviderLiteral}`,
  );

  return await TraceExecutionTime(
    REASONING_MODULE_IDENTIFIER,
    executionOperationCode,
    correlationIdentifier,
    async (): Promise<IInferenceResponse> => {
      try {
        const validatedRequestSnapshot = validateRequestContract(
          unvalidatedRequestSnapshot,
          correlationIdentifier,
        );

        const mergedOptionsSnapshot = buildMergedExecutionOptions(
          validatedRequestSnapshot,
          correlationIdentifier,
          executionOptionsSnapshot,
        );

        const validatedInferenceResult = await ExecuteInferenceWithFailover({
          payloadSnapshot: validatedRequestSnapshot,
          primaryProviderLiteral: validatedProviderLiteral,
          optionsSnapshot: mergedOptionsSnapshot,
          ...(mergedOptionsSnapshot.isFailoverEnabledBoolean !== undefined && {
            isFailoverEnabledBoolean: mergedOptionsSnapshot.isFailoverEnabledBoolean,
          }),
        });

        EmitBrainReasoningTelemetry({
          moduleIdentifierLiteral: REASONING_MODULE_IDENTIFIER,
          validatedInferenceResult,
          validatedRequestSnapshot,
          targetAiProviderLiteral: validatedProviderLiteral,
          correlationIdentifier,
        });

        return validatedInferenceResult;
      } catch (caughtExecutionError: unknown) {
        throw NormalizeBrainOrchestrationError({
          caughtExecutionError,
          moduleIdentifierLiteral: REASONING_MODULE_IDENTIFIER,
          targetAiProviderLiteral: validatedProviderLiteral,
          correlationIdentifier,
        });
      }
    },
  );
};

/**
 * @name CognitiveReasoningOrchestrator
 * @description Alias institucional bajo norma ISO/IEC 11179 sin metáforas.
 */
export const CognitiveReasoningOrchestrator = BrainOrchestrator;
