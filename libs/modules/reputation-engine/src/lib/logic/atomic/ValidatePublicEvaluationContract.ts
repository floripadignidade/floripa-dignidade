/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/ValidatePublicEvaluationContract.ts
 * @section Reputation Logic - Public Evaluation Contract Validator (Atom)
 * @description Átomo encargado exclusivamente de la validación estructural del
 * pulso de evaluación ciudadana. Emite telemetría localizada conforme a
 * `TelemetrySignalSchema` y protege datos personales (LGPD) sin registrar cuerpos crudos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ResolveReputationDictionary } from '../../i18n/ResolveReputationDictionary';
import {
  type IPublicEvaluationPulse,
  PublicEvaluationPulseSchema,
} from '../../schemas/PublicEvaluationPulse.schema';

const ATOM_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'PUBLIC_EVALUATION_CONTRACT_VALIDATOR',
);
const CORRUPTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EVALUATION_CONTRACT_VIOLATION',
);

/**
 * Valida la integridad estructural de un pulso de evaluación ciudadana.
 *
 * @param unvalidatedPayloadSnapshot - Datos crudos capturados por la interfaz o gateway.
 * @param correlationIdentifierFallback - Identificador UUID v4 de trazabilidad forense.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 * @returns {IPublicEvaluationPulse} Pulso validado, congelado y tipado nominalmente.
 * @throws {ValidationException} Si el contrato estructural es violado.
 */
export const ValidatePublicEvaluationContract = (
  unvalidatedPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): IPublicEvaluationPulse => {
  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const validationResult = PublicEvaluationPulseSchema.safeParse(unvalidatedPayloadSnapshot);

  if (!validationResult.success) {
    const structuralIssuesCollection = validationResult.error.flatten();
    const dictionarySnapshot = ResolveReputationDictionary(localeIdentifier);

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
      operationCodeLiteral: CORRUPTION_OPERATION_CODE,
      correlationIdentifier: resolvedCorrelationIdentifier,
      messageContentLiteral: dictionarySnapshot.logs.INVALID_PULSE_STRUCTURE,
      semanticIntentTag: 'REPUTATION_VALIDATION_WARNING',
      contextMetadataSnapshot: Object.freeze({
        issuesCollection: structuralIssuesCollection,
        rawPayloadTypeLiteral: typeof unvalidatedPayloadSnapshot,
      }),
    });

    const validationException = new ValidationException(
      dictionarySnapshot.errors.REPUTATION_PULSE_ADN_CORRUPTO,
      {
        structuralIssuesCollection,
        correlationIdentifier: resolvedCorrelationIdentifier,
      },
    );

    ReportForensicException(validationException, resolvedCorrelationIdentifier);
    throw validationException;
  }

  return Object.freeze(validationResult.data);
};
