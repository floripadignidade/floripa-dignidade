/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/MergeInferenceExecutionOptions.ts
 * @section Cognitive Logic - Shared Orchestration Options & Provider Validator (Atom)
 * @description Átomo DRY reutilizado por `BrainOrchestrator` y `AnalyzeSystemHealthInference`
 * para validar el proveedor contra `AIProviderSchema` y combinar sugerencias de solicitud
 * con las opciones explícitas de ejecución.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import { type CorrelationIdentifier, ReportForensicException } from '@floripa-dignidade/telemetry';

import { AIProviderSchema, type TAIProvider } from '../../schemas/Inference.schema';
import {
  type IInferenceRequest,
  InferenceRequestSchema,
} from '../../schemas/InferenceRequest.schema';
import type { IInferenceExecutionOptions } from '../IntelligenceProviderFactory';

/**
 * Valida que el proveedor solicitado pertenezca al catálogo SSOT `AIProviderSchema`.
 */
export const ValidateCognitiveProviderAction = (
  targetAiProviderLiteral: unknown,
  correlationIdentifier: CorrelationIdentifier,
): TAIProvider => {
  const providerValidationResult = AIProviderSchema.safeParse(targetAiProviderLiteral);

  if (!providerValidationResult.success) {
    const validationException = new ValidationException('PROVEEDOR_COGNITIVO_NO_AUTORIZADO', {
      attemptedProviderLiteral: targetAiProviderLiteral,
      validationIssuesCollection: providerValidationResult.error.flatten(),
      correlationIdentifier,
    });

    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return providerValidationResult.data;
};

const extractRequestHintsSnapshot = (
  rawOrValidatedRequest: unknown,
): Partial<IInferenceRequest> => {
  const parsedRequestHints = InferenceRequestSchema.safeParse(rawOrValidatedRequest);
  return parsedRequestHints.success ? parsedRequestHints.data : {};
};

/**
 * Combina opciones explícitas de invocación con metadatos opcionales presentes en la solicitud.
 */
export const MergeInferenceExecutionOptions = (
  rawOrValidatedRequest: unknown,
  correlationIdentifier: CorrelationIdentifier,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): IInferenceExecutionOptions => {
  const explicitOptions: IInferenceExecutionOptions = executionOptionsSnapshot ?? {};
  const requestHints = extractRequestHintsSnapshot(rawOrValidatedRequest);

  const preferredModelIdentifier =
    explicitOptions.preferredModelIdentifier ?? requestHints.preferredModelIdentifier;
  const systemInstructionPromptLiteral =
    explicitOptions.systemInstructionPromptLiteral ?? requestHints.systemInstructionPromptLiteral;
  const responseMimeTypeLiteral =
    explicitOptions.responseMimeTypeLiteral ?? requestHints.responseMimeTypeLiteral;
  const localeIdentifier = explicitOptions.localeIdentifier ?? requestHints.localeIdentifier;

  return {
    ...explicitOptions,
    ...(preferredModelIdentifier !== undefined && { preferredModelIdentifier }),
    ...(systemInstructionPromptLiteral !== undefined && { systemInstructionPromptLiteral }),
    ...(responseMimeTypeLiteral !== undefined && { responseMimeTypeLiteral }),
    ...(localeIdentifier !== undefined && { localeIdentifier }),
    correlationIdentifier,
  };
};
