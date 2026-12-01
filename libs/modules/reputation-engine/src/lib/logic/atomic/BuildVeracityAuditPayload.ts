/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/BuildVeracityAuditPayload.ts
 * @section Reputation Logic - Cognitive Payload Builder (Atom)
 * @description Átomo de lógica pura encargado de ensamblar el payload y la directiva
 * de sistema para solicitar salida JSON estricta al motor de análisis cognitivo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Instrucción de sistema para garantizar respuesta JSON estricta compatible con `VeracityAnalysisSchema`.
 */
export const VERACITY_SYSTEM_INSTRUCTION_PROMPT_LITERAL =
  'Evalúa éticamente el testimonio ciudadano y responde EXCLUSIVAMENTE con un objeto JSON válido con las claves exactas: ' +
  '{"veracityConfidenceScoreNumeric": number (0.0 a 1.0), ' +
  '"semanticFlagsCollection": string[] (valores permitidos: HATE_SPEECH_DETECTED, SPAM_BOT_PATTERN, LOGICAL_INCONSISTENCY, SARCASM_DETECTED, OBJECTIVE_TESTIMONY, BIASED_REPRESENTATION), ' +
  '"moderationActionSuggestion": "APPROVE" | "FLAG_FOR_REVIEW" | "REJECT", ' +
  '"inferenceReasoningLiteral": string}. No incluyas texto ni bloques Markdown adicionales.';

/**
 * Ensambla el snapshot de auditoría para el orquestador cognitivo.
 *
 * @param qualitativeCommentaryLiteral - Testimonio ciudadano a evaluar.
 * @returns {Readonly<Record<string, unknown>>} Contexto estructurado inmutable.
 */
export const BuildVeracityAuditPayload = (
  qualitativeCommentaryLiteral: string,
): Readonly<Record<string, unknown>> =>
  Object.freeze({
    targetTextToAudit: qualitativeCommentaryLiteral,
    auditTaskIdentifier: 'VERACITY_AND_ETHICS_SCAN',
  });
