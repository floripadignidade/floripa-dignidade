/**
 * @file libs/engines/health-analysis/src/lib/logic/BrainOrchestrator.ts
 * @section Cognitive Logic - Cognitive Reasoning Orchestrator
 * @description Orquestador central de inferencia predictiva y preventiva de salud.
 * Valida la solicitud con Zod, selecciona automáticamente el proveedor activo cuando se omite,
 * propaga opciones hacia `ExecuteInferenceWithFailover` y emite telemetría SRE única.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IInferenceResponse, TAIProvider } from '../schemas/Inference.schema';
import { type IInferenceRequest, InferenceRequestSchema } from '../schemas/InferenceRequest.schema';
import { EmitBrainReasoningTelemetry } from './atomic/EmitBrainReasoningTelemetry';
import { ExecuteInferenceWithFailover } from './atomic/ExecuteInferenceWithFailover';
import {
  MergeInferenceExecutionOptions,
  ValidateCognitiveProviderAction,
} from './atomic/MergeInferenceExecutionOptions';
import { NormalizeBrainOrchestrationError } from './atomic/NormalizeBrainOrchestrationError';
import {
  type IInferenceExecutionOptions,
  ResolveDefaultCognitiveProvider,
} from './IntelligenceProviderFactory';

const REASONING_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'COGNITIVE_REASONING_ORCHESTRATOR',
);

const validateRequestContract = (
  unvalidatedRequestSnapshot: unknown,
  correlationIdentifier: string,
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

/**
 * Ejecuta una sesión de razonamiento cognitivo con conmutación automática entre proveedores.
 */
export const BrainOrchestrator = async (
  unvalidatedRequestSnapshot: unknown,
  targetAiProviderLiteral: TAIProvider = ResolveDefaultCognitiveProvider(),
  correlationIdentifierFallback?: string,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): Promise<IInferenceResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    executionOptionsSnapshot?.correlationIdentifier ?? correlationIdentifierFallback,
  );
  const validatedProviderLiteral = ValidateCognitiveProviderAction(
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
        const mergedOptionsSnapshot = MergeInferenceExecutionOptions(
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

export const CognitiveReasoningOrchestrator = BrainOrchestrator;
