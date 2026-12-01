/**
 * @file libs/modules/identity/src/lib/logic/atomic/AnonymizeIdentityName.ts
 * @section User Management & Identity - Identity Name Anonymizer (Atom)
 * @description Átomo de lógica pura encargado de transformar nombres legales en firmas
 * públicas opacas (`NOMBRE I.`), protegiendo la privacidad ciudadana bajo LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  AnonymizeIdentityNameSchema,
  type IAnonymizeIdentityNameParameters,
} from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('IDENTITY_NAME_ANONYMIZER_ATOM');
const TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_IDENTITY_NAME_ANONYMIZATION_TRANSACTION',
);
const SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('IDENTITY_NAME_SUCCESSFULLY_ANONYMIZED');

/**
 * Transforma un nombre civil completo en una firma pública anonimizada (`"ANA S."`).
 *
 * @param parametersSnapshot - Nombre legal y respaldo anónimo validados por contrato.
 * @param correlationIdentifierFallback - UUID v4 opcional para enlazar trazabilidad.
 * @returns {Promise<string>} Firma pública anonimizada.
 * @throws {ValidationException} Si la entrada incumple `AnonymizeIdentityNameSchema`.
 */
export const AnonymizeIdentityName = async (
  parametersSnapshot: IAnonymizeIdentityNameParameters,
  correlationIdentifierFallback?: string,
): Promise<string> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    ATOM_MODULE_IDENTIFIER,
    TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<string> => {
      const validationResult = AnonymizeIdentityNameSchema.safeParse(parametersSnapshot);

      if (!validationResult.success) {
        const validationException = new ValidationException(
          'IDENTITY_ANONYMIZATION_CONTRACT_VIOLATION',
          {
            validationIssuesCollection: validationResult.error.flatten(),
            correlationIdentifier,
          },
        );
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      const { fullLegalNameLiteral, anonymousPlaceholderLiteral } = validationResult.data;
      const sanitizedNameLiteral = fullLegalNameLiteral.toUpperCase().trim();
      const nameSegmentsCollection = sanitizedNameLiteral.split(/\s+/);

      if (nameSegmentsCollection.length === 0 || sanitizedNameLiteral === '') {
        return anonymousPlaceholderLiteral;
      }

      const firstNameLiteral = nameSegmentsCollection[0] ?? '';
      let finalAnonymizedResultLiteral = firstNameLiteral;

      if (nameSegmentsCollection.length > 1) {
        const lastNamePartLiteral = nameSegmentsCollection[nameSegmentsCollection.length - 1] ?? '';
        const lastNameInitialLiteral = lastNamePartLiteral.charAt(0);
        finalAnonymizedResultLiteral = `${firstNameLiteral} ${lastNameInitialLiteral}.`;
      }

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
        operationCodeLiteral: SUCCESS_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'Protocolo de privacidad de identidad ejecutado con éxito.',
        semanticIntentTag: 'PII_PROTECTION_ENFORCEMENT',
        contextMetadataSnapshot: Object.freeze({
          resultSnapshotLiteral: finalAnonymizedResultLiteral,
          originalNameLengthQuantity: fullLegalNameLiteral.length,
          segmentsCountQuantity: nameSegmentsCollection.length,
        }),
      });

      return finalAnonymizedResultLiteral;
    },
  );
};
