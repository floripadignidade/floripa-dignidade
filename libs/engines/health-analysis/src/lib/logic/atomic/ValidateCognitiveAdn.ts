/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/ValidateCognitiveAdn.ts
 * @section Cognitive Logic - AI Response Validator Atom
 * @description Átomo encargado de la auditoría estructural de las respuestas
 * generadas por los proveedores externos de inteligencia artificial. Protege al
 * ecosistema contra alucinaciones o desviaciones de contrato mediante validación
 * estricta Zod, acotamiento y sanitización de evidencia diagnóstica, reporte forense
 * único y sellado inmutable de salida.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { type IInferenceResponse, InferenceResponseSchema } from '../../schemas/Inference.schema';

const VALIDATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'COGNITIVE_ADN_VALIDATOR_ATOM',
);

const HALLUCINATION_DETECTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'AI_HALLUCINATION_DETECTED',
);

const MAXIMUM_DIAGNOSTIC_PREVIEW_LENGTH_QUANTITY = 512;

const SENSITIVE_CREDENTIAL_PATTERN =
  /(?:Bearer\s+[A-Za-z0-9\-._~+/]+=*|AIza[0-9A-Za-z_-]{16,}|AQ\.[0-9A-Za-z_-]{16,}|hf_[A-Za-z0-9]{8,}|re_[A-Za-z0-9_]{8,}|sb_secret_[A-Za-z0-9_-]{8,})/g;

const REPORTED_COGNITIVE_EXCEPTIONS = new WeakSet<GlobalBaseException>();

/**
 * Registra una instancia de excepción ya reportada para suprimir duplicados en capas superiores.
 *
 * @param exceptionInstance - Excepción de dominio ya enviada a `ReportForensicException`.
 */
export const markCognitiveExceptionReportedAction = (
  exceptionInstance: GlobalBaseException,
): void => {
  REPORTED_COGNITIVE_EXCEPTIONS.add(exceptionInstance);
};

/**
 * Verifica si una excepción de dominio ya fue reportada por un átomo cognitivo previo.
 *
 * @param exceptionInstance - Excepción de dominio bajo evaluación.
 * @returns {boolean} `true` si la instancia ya fue reportada.
 */
export const isCognitiveExceptionAlreadyReportedAction = (
  exceptionInstance: GlobalBaseException,
): boolean => REPORTED_COGNITIVE_EXCEPTIONS.has(exceptionInstance);

/**
 * Sanitiza y acota cadenas diagnósticas evitando exposición de credenciales o truncamiento excesivo.
 *
 * @param rawDiagnosticLiteral - Cadena diagnóstica cruda capturada.
 * @returns {string} Cadena acotada y libre de patrones sensibles conocidos.
 */
export const sanitizeCognitiveDiagnosticTextAction = (rawDiagnosticLiteral: string): string => {
  const redactedLiteral = rawDiagnosticLiteral.replace(
    SENSITIVE_CREDENTIAL_PATTERN,
    '[REDACTED_SECRET]',
  );

  return redactedLiteral.length > MAXIMUM_DIAGNOSTIC_PREVIEW_LENGTH_QUANTITY
    ? `${redactedLiteral.slice(0, MAXIMUM_DIAGNOSTIC_PREVIEW_LENGTH_QUANTITY)}...`
    : redactedLiteral;
};

const serializeBoundedDiagnosticPreview = (rawAiPayloadSnapshot: unknown): string => {
  try {
    const serializedLiteral =
      typeof rawAiPayloadSnapshot === 'string'
        ? rawAiPayloadSnapshot
        : (JSON.stringify(rawAiPayloadSnapshot) ?? String(rawAiPayloadSnapshot));

    return sanitizeCognitiveDiagnosticTextAction(serializedLiteral);
  } catch {
    return 'UNSERIALIZABLE_AI_PAYLOAD_SNAPSHOT';
  }
};

/**
 * Valida que el payload devuelto por el proveedor de IA cumpla con `InferenceResponseSchema`.
 *
 * @param rawAiPayloadSnapshot - Datos crudos devueltos por el proveedor externo de inferencia.
 * @param correlationIdentifierFallback - Identificador UUID v4 de trazabilidad del flujo superior.
 * @returns {IInferenceResponse} Respuesta certificada, tipada y sellada inmutablemente.
 * @throws {InternalSystemException} Si la respuesta viola el contrato estructural esperado.
 */
export const ValidateCognitiveAdn = (
  rawAiPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
): IInferenceResponse => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const validationResult = InferenceResponseSchema.safeParse(rawAiPayloadSnapshot);

  if (!validationResult.success) {
    const validationIssuesCollection = validationResult.error.flatten();

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'CRITICAL',
      moduleIdentifierLiteral: VALIDATOR_MODULE_IDENTIFIER,
      operationCodeLiteral: HALLUCINATION_DETECTED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'La respuesta del proveedor de IA incumple el contrato estructural InferenceResponseSchema.',
      semanticIntentTag: 'AI_RESPONSE_CONTRACT_VIOLATION',
      contextMetadataSnapshot: Object.freeze({
        validationIssuesCollection,
        rawPayloadTypeLiteral: typeof rawAiPayloadSnapshot,
        rawPayloadPreviewLiteral: serializeBoundedDiagnosticPreview(rawAiPayloadSnapshot),
      }),
    });

    const systemException = new InternalSystemException('ALUCINACION_O_ADN_COGNITIVO_CORRUPTO', {
      validationIssuesCollection,
      correlationIdentifier,
    });

    ReportForensicException(systemException, correlationIdentifier);
    markCognitiveExceptionReportedAction(systemException);
    throw systemException;
  }

  return Object.freeze(validationResult.data);
};
