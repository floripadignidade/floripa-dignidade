/**
 * @file tests/src/lib/modules/reputation-engine/ReputationEngineModule.spec.ts
 * @section Quality Assurance - Reputation Engine Mirror Specification
 * @description Valida contratos Zod de pulsos de evaluación, omisión segura de auditoría
 * cognitiva sin comentario, extracción JSON estructurada (`metadata.structuredJsonOutput` y
 * `observation`), contingencia determinista `FLAG_FOR_REVIEW`, inmutabilidad `Object.isFrozen`
 * y preservación de `GlobalBaseException` sin reporte duplicado.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { InternalSystemException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  AnalyzeEvaluationVeracity,
  ProcessPublicEvaluationSubmission,
  PublicEvaluationSubmissionResultSchema,
  ResolveReputationDictionary,
} from '@floripa-dignidade/reputation-engine';

const mockBrainOrchestratorAction = jest.fn();

jest.mock('@floripa-dignidade/health-analysis-engine', () => ({
  BrainOrchestrator: (...argsCollection: unknown[]) =>
    mockBrainOrchestratorAction(...argsCollection),
}));

const SAMPLE_TRANSACTION_UUID = '11111111-1111-4111-8111-111111111111';
const SAMPLE_ENTITY_UUID = '22222222-2222-4222-8222-222222222222';
const SAMPLE_EVALUATOR_UUID = '33333333-3333-4333-8333-333333333333';
const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';

describe('@floripa-dignidade/reputation-engine', () => {
  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    mockBrainOrchestratorAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe resolver diccionarios localizados en pt-BR, es-ES y en-US con respaldo a pt-BR', () => {
    expect(ResolveReputationDictionary('es-ES').logs.SUBMISSION_NOMINAL).toContain('Evaluación');
    expect(ResolveReputationDictionary('en-US').logs.SUBMISSION_NOMINAL).toContain('Public');
    expect(ResolveReputationDictionary('fr-FR').logs.SUBMISSION_NOMINAL).toContain('Avaliação');
  });

  it('debe procesar un pulso puramente cuantitativo sin invocar el motor cognitivo y sellar el resultado', async () => {
    const resultSnapshot = await ProcessPublicEvaluationSubmission(
      {
        evaluationTransactionIdentifier: SAMPLE_TRANSACTION_UUID,
        targetEntityIdentifier: SAMPLE_ENTITY_UUID,
        targetEntityType: 'INSTITUTIONAL_ORGANIZATION',
        evaluatorIdentityIdentifier: SAMPLE_EVALUATOR_UUID,
        quantitativeTrustScoreNumeric: 0.9,
      },
      SAMPLE_CORRELATION_UUID,
      'es-ES',
    );

    expect(mockBrainOrchestratorAction).not.toHaveBeenCalled();
    expect(resultSnapshot.veracityAuditMetadata).toBeUndefined();
    expect(resultSnapshot.correlationIdentifier).toBe(SAMPLE_CORRELATION_UUID);
    expect(Object.isFrozen(resultSnapshot)).toBe(true);
    expect(PublicEvaluationSubmissionResultSchema.safeParse(resultSnapshot).success).toBe(true);
  });

  it('debe extraer JSON estructurado desde metadata.structuredJsonOutput y aprobar testimonio objetivo', async () => {
    mockBrainOrchestratorAction.mockResolvedValue({
      analysisId: SAMPLE_CORRELATION_UUID,
      confidenceScore: 0.92,
      observation: '{}',
      suggestedAction: 'NONE',
      detectedAnomalies: [],
      metadata: {
        structuredJsonOutput: {
          veracityConfidenceScoreNumeric: 0.92,
          semanticFlagsCollection: ['OBJECTIVE_TESTIMONY'],
          moderationActionSuggestion: 'APPROVE',
          inferenceReasoningLiteral: 'Relato objetivo respaldado por datos verificables.',
        },
      },
    });

    const resultSnapshot = await ProcessPublicEvaluationSubmission(
      {
        evaluationTransactionIdentifier: SAMPLE_TRANSACTION_UUID,
        targetEntityIdentifier: SAMPLE_ENTITY_UUID,
        targetEntityType: 'NEWS_ARTICLE_CONTENT',
        evaluatorIdentityIdentifier: SAMPLE_EVALUATOR_UUID,
        quantitativeTrustScoreNumeric: 0.85,
        qualitativeCommentaryLiteral: 'La rendición de cuentas coincide con los datos del portal.',
      },
      SAMPLE_CORRELATION_UUID,
      'es-ES',
    );

    expect(mockBrainOrchestratorAction).toHaveBeenCalledTimes(1);
    const [requestArg] = mockBrainOrchestratorAction.mock.calls[0] as [Record<string, unknown>];
    expect(requestArg['responseMimeTypeLiteral']).toBe('application/json');
    expect(resultSnapshot.veracityAuditMetadata?.moderationActionSuggestion).toBe('APPROVE');
    expect(resultSnapshot.veracityAuditMetadata?.veracityConfidenceScoreNumeric).toBe(0.92);
  });

  it('debe extraer JSON desde observation con bloques Markdown cuando structuredJsonOutput no está presente', async () => {
    mockBrainOrchestratorAction.mockResolvedValue({
      analysisId: SAMPLE_CORRELATION_UUID,
      confidenceScore: 0.88,
      observation:
        '```json\n{"veracityConfidenceScoreNumeric":0.88,"semanticFlagsCollection":["OBJECTIVE_TESTIMONY"],"moderationActionSuggestion":"APPROVE","inferenceReasoningLiteral":"Contenido veraz."}\n```',
      suggestedAction: 'NONE',
      detectedAnomalies: [],
      metadata: {},
    });

    const veracityResult = await AnalyzeEvaluationVeracity({
      qualitativeContentLiteral: 'Informe detallado con fechas y montos verificados en acta.',
      targetEntityIdentifier: SAMPLE_ENTITY_UUID,
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });

    expect(veracityResult.moderationActionSuggestion).toBe('APPROVE');
    expect(veracityResult.veracityConfidenceScoreNumeric).toBe(0.88);
  });

  it('debe aplicar contingencia FLAG_FOR_REVIEW si el proveedor cognitivo retorna respuesta degradada o inválida', async () => {
    mockBrainOrchestratorAction.mockResolvedValue({
      analysisId: SAMPLE_CORRELATION_UUID,
      confidenceScore: 0,
      observation: 'respuesta no estructurada',
      suggestedAction: 'NONE',
      detectedAnomalies: ['UNCONFIGURED_CREDENTIALS'],
      metadata: { isFaultyBoolean: true },
    });

    const veracityResult = await AnalyzeEvaluationVeracity({
      qualitativeContentLiteral: 'Testimonio ciudadano pendiente de validación manual en cola.',
      targetEntityIdentifier: SAMPLE_ENTITY_UUID,
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });

    expect(veracityResult.moderationActionSuggestion).toBe('FLAG_FOR_REVIEW');
    expect(veracityResult.veracityConfidenceScoreNumeric).toBe(0.5);
    expect(veracityResult.semanticFlagsCollection).toContain('LOGICAL_INCONSISTENCY');
  });

  it('debe rechazar pulsos corruptos con ValidationException y propagar GlobalBaseException sin re-envolver', async () => {
    await expect(
      ProcessPublicEvaluationSubmission({ invalidField: true }, SAMPLE_CORRELATION_UUID, 'pt-BR'),
    ).rejects.toThrow(ValidationException);

    const upstreamError = new InternalSystemException('UPSTREAM_PROVIDER_COLLAPSE', {
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });
    mockBrainOrchestratorAction.mockRejectedValue(upstreamError);

    await expect(
      ProcessPublicEvaluationSubmission(
        {
          evaluationTransactionIdentifier: SAMPLE_TRANSACTION_UUID,
          targetEntityIdentifier: SAMPLE_ENTITY_UUID,
          targetEntityType: 'HUMAN_RIGHTS_REPORT',
          evaluatorIdentityIdentifier: SAMPLE_EVALUATOR_UUID,
          quantitativeTrustScoreNumeric: 0.7,
          qualitativeCommentaryLiteral:
            'Descripción completa para validar propagación de excepción.',
        },
        SAMPLE_CORRELATION_UUID,
      ),
    ).rejects.toBe(upstreamError);
  });
});
