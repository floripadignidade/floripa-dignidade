/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/BuildOpenAICompatibleRequestPayload.ts
 * @section AI Providers - OpenAI-Compatible Request Payload Builder (Atom)
 * @description Serializa de forma segura la carga útil hacia el esquema oficial
 * `POST /chat/completions`, aplicando el campo de límite de tokens correspondiente al
 * proveedor (`max_completion_tokens` en Groq; `max_tokens` en OpenRouter y Hugging Face)
 * y reforzando la instrucción JSON cuando se solicita `application/json`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';

import type { IOpenAICompatibleResolvedConfiguration } from '../schemas/OpenAICompatibleInferenceDriver.schema';

const DEFAULT_SYSTEM_INSTRUCTION_PROMPT_LITERAL =
  'You are the Floripa Dignidade civic integrity and algorithmic health analysis engine. Respond concisely with structured technical diagnostics.';

const JSON_OUTPUT_INSTRUCTION_SUFFIX_LITERAL =
  ' Respond strictly with valid raw JSON without markdown code fences.';

const serializePromptContentAction = (
  unvalidatedIntelligencePayloadSnapshot: unknown,
  correlationIdentifier: string,
): string => {
  if (
    unvalidatedIntelligencePayloadSnapshot === undefined ||
    unvalidatedIntelligencePayloadSnapshot === null
  ) {
    throw new ValidationException('OPENAI_COMPATIBLE_EMPTY_INFERENCE_PAYLOAD', {
      correlationIdentifier,
    });
  }

  if (typeof unvalidatedIntelligencePayloadSnapshot === 'string') {
    const trimmedPromptLiteral = unvalidatedIntelligencePayloadSnapshot.trim();
    if (trimmedPromptLiteral.length === 0) {
      throw new ValidationException('OPENAI_COMPATIBLE_EMPTY_INFERENCE_PAYLOAD', {
        correlationIdentifier,
      });
    }
    return trimmedPromptLiteral;
  }

  try {
    return JSON.stringify(unvalidatedIntelligencePayloadSnapshot);
  } catch (caughtSerializationError: unknown) {
    const errorDescriptionLiteral =
      caughtSerializationError instanceof Error
        ? caughtSerializationError.message
        : String(caughtSerializationError);

    throw new ValidationException('OPENAI_COMPATIBLE_PAYLOAD_SERIALIZATION_FAILED', {
      originalErrorLiteral: errorDescriptionLiteral,
      correlationIdentifier,
    });
  }
};

/**
 * Construye el cuerpo JSON serializado para `POST /chat/completions`.
 *
 * @param unvalidatedIntelligencePayloadSnapshot - Prompt o contexto estructurado a evaluar.
 * @param configurationSnapshot - Configuración certificada con proveedor, modelo y cuota de tokens.
 * @param correlationIdentifier - Identificador UUID v4 de correlación forense.
 * @param systemInstructionPromptLiteral - Instrucción de sistema opcional.
 * @returns {{ readonly serializedBodyLiteral: string; readonly promptLengthQuantity: number }}
 * @throws {ValidationException} Si la carga útil está vacía o falla la serialización JSON.
 */
export const BuildOpenAICompatibleRequestPayload = (
  unvalidatedIntelligencePayloadSnapshot: unknown,
  configurationSnapshot: IOpenAICompatibleResolvedConfiguration,
  correlationIdentifier: string,
  systemInstructionPromptLiteral: string = DEFAULT_SYSTEM_INSTRUCTION_PROMPT_LITERAL,
): { readonly serializedBodyLiteral: string; readonly promptLengthQuantity: number } => {
  const promptContentLiteral = serializePromptContentAction(
    unvalidatedIntelligencePayloadSnapshot,
    correlationIdentifier,
  );

  const effectiveSystemInstructionLiteral =
    configurationSnapshot.responseMimeTypeLiteral === 'application/json'
      ? `${systemInstructionPromptLiteral}${JSON_OUTPUT_INSTRUCTION_SUFFIX_LITERAL}`
      : systemInstructionPromptLiteral;

  const requestBodySnapshot: Record<string, unknown> = {
    model: configurationSnapshot.modelIdentifierLiteral,
    messages: [
      { role: 'system', content: effectiveSystemInstructionLiteral },
      { role: 'user', content: promptContentLiteral },
    ],
    [configurationSnapshot.maxTokensFieldLiteral]: configurationSnapshot.maxOutputTokensQuantity,
    temperature: configurationSnapshot.temperatureNumeric,
  };

  return Object.freeze({
    serializedBodyLiteral: JSON.stringify(requestBodySnapshot),
    promptLengthQuantity: promptContentLiteral.length,
  });
};
