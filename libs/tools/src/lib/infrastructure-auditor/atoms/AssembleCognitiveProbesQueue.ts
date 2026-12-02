/**
 * @file libs/tools/src/lib/infrastructure-auditor/atoms/AssembleCognitiveProbesQueue.ts
 * @section Infrastructure Auditor - Cognitive Probes Queue Assembler Atom
 * @description Átomo encargado de evaluar las credenciales cognitivas presentes en el
 * entorno (`GROQ_API_KEY`, `OPENROUTER_API_KEY`, `GOOGLE_GEMINI_API_KEY`,
 * `HUGGING_FACE_API_TOKEN`) y ensamblar la cola dinámica de sondas concurrentes.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { AuditGoogleGeminiCognitiveProbe } from '../probes/AuditGoogleGeminiCognitiveProbe';
import { AuditHuggingFaceCognitiveProbe } from '../probes/AuditHuggingFaceCognitiveProbe';
import { AuditOpenAICompatibleCognitiveProbe } from '../probes/AuditOpenAICompatibleCognitiveProbe';
import type { IIndividualProviderAuditSnapshot } from '../schemas/CloudInfrastructureAuditReport.schema';

const isValidSecretCandidateBoolean = (
  environmentSnapshot: Readonly<Record<string, string | undefined>>,
  variableNameLiteral: string,
  prefixLiteral?: string,
  minimumLengthQuantity = 10,
): boolean => {
  const candidateValue = environmentSnapshot[variableNameLiteral]?.trim();
  if (!candidateValue || candidateValue.length < minimumLengthQuantity) {
    return false;
  }
  return prefixLiteral ? candidateValue.startsWith(prefixLiteral) : true;
};

/**
 * Ensambla dinámicamente las promesas de sondas cognitivas según las credenciales configuradas.
 *
 * @param environmentMetadataSnapshot - Metadatos de entorno capturados de forma segura.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad forense.
 * @returns {Array<Promise<IIndividualProviderAuditSnapshot>>} Cola de promesas de sondas de IA.
 */
export const AssembleCognitiveProbesQueue = (
  environmentMetadataSnapshot: Readonly<Record<string, string | undefined>>,
  correlationIdentifier: string,
): Array<Promise<IIndividualProviderAuditSnapshot>> => {
  const cognitiveProbesQueueCollection: Array<Promise<IIndividualProviderAuditSnapshot>> = [];

  if (isValidSecretCandidateBoolean(environmentMetadataSnapshot, 'GROQ_API_KEY', 'gsk_', 20)) {
    cognitiveProbesQueueCollection.push(
      AuditOpenAICompatibleCognitiveProbe('GROQ', correlationIdentifier),
    );
  }

  if (
    isValidSecretCandidateBoolean(environmentMetadataSnapshot, 'OPENROUTER_API_KEY', 'sk-or-', 20)
  ) {
    cognitiveProbesQueueCollection.push(
      AuditOpenAICompatibleCognitiveProbe('OPENROUTER', correlationIdentifier),
    );
  }

  const isGeminiCandidateBoolean =
    isValidSecretCandidateBoolean(
      environmentMetadataSnapshot,
      'GOOGLE_GEMINI_API_KEY',
      'AIza',
      20,
    ) ||
    isValidSecretCandidateBoolean(environmentMetadataSnapshot, 'GOOGLE_GEMINI_API_KEY', 'AQ.', 20);

  if (isGeminiCandidateBoolean) {
    cognitiveProbesQueueCollection.push(AuditGoogleGeminiCognitiveProbe(correlationIdentifier));
  }

  if (
    isValidSecretCandidateBoolean(environmentMetadataSnapshot, 'HUGGING_FACE_API_TOKEN', 'hf_', 10)
  ) {
    cognitiveProbesQueueCollection.push(AuditHuggingFaceCognitiveProbe(correlationIdentifier));
  }

  if (cognitiveProbesQueueCollection.length === 0) {
    cognitiveProbesQueueCollection.push(
      AuditOpenAICompatibleCognitiveProbe('GROQ', correlationIdentifier),
    );
  }

  return cognitiveProbesQueueCollection;
};
