/**
 * @file libs/shared/utility/src/logic/MaskSovereignIdentity.ts
 * @section Shared Utility - Citizen Identity Privacy Masking Orchestrator
 * @description Orquestador de lógica pura encargado de coordinar el enmascaramiento
 * de datos personales (PII) en cumplimiento de la LGPD (Lei 13.709/2018), delegando
 * en estrategias especializadas bajo `TraceExecutionTime` y tipado nominal sellado.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ApplyBrazilianDocumentMask } from './masking/ApplyBrazilianDocumentMask';
import { ApplyCitizenNameMask } from './masking/ApplyCitizenNameMask';
import { ApplyElectronicMailMask } from './masking/ApplyElectronicMailMask';
import {
  type IMaskIdentityParameters,
  MaskIdentityParametersSchema,
  type TIdentityMaskingStrategy,
} from './schemas/MaskSovereignIdentity.schema';

const MASKING_ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'PRIMARY_PRIVACY_PROTECTION_ORCHESTRATOR',
);

const MASKING_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_PII_PROTECTION_TRANSACTION',
);

const MASKING_VIOLATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'MASKING_CONTRACT_VIOLATION',
);

const PRIVACY_SHIELD_APPLIED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('PRIVACY_SHIELD_APPLIED');

/**
 * @name MaskedIdentityLiteralSchema
 * @description Contrato Zod con marca nominal para literales de identidad enmascarados.
 */
export const MaskedIdentityLiteralSchema = z
  .string()
  .min(1, { message: 'LA_IDENTIDAD_ENMASCARADA_NO_PUEDE_ESTAR_VACIA' })
  .brand<'MaskedIdentityLiteral'>();

export type TMaskedIdentityLiteral = z.infer<typeof MaskedIdentityLiteralSchema>;

const MASKING_STRATEGIES_MAPPING: Readonly<
  Record<TIdentityMaskingStrategy, (unmaskedValueLiteral: string) => string>
> = Object.freeze({
  BRAZILIAN_DOCUMENT: ApplyBrazilianDocumentMask,
  CITIZEN_NAME: ApplyCitizenNameMask,
  ELECTRONIC_MAIL: (electronicMailInputLiteral: string) =>
    ApplyElectronicMailMask(electronicMailInputLiteral.toLowerCase()),
});

/**
 * Ejecuta el enmascaramiento determinista de una identidad ciudadana según la estrategia indicada.
 *
 * @param maskingParametersSnapshot - Snapshot inmutable con dato sensible y estrategia.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para enlazar trazabilidad.
 * @returns {Promise<TMaskedIdentityLiteral>} Identidad enmascarada sellada nominalmente.
 */
export const MaskCitizenIdentity = async (
  maskingParametersSnapshot: IMaskIdentityParameters,
  correlationIdentifierFallback?: string,
): Promise<TMaskedIdentityLiteral> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    MASKING_ORCHESTRATOR_IDENTIFIER,
    MASKING_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<TMaskedIdentityLiteral> => {
      const validationResultSnapshot =
        MaskIdentityParametersSchema.safeParse(maskingParametersSnapshot);

      if (!validationResultSnapshot.success) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'WARNING',
          moduleIdentifierLiteral: MASKING_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: MASKING_VIOLATION_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Violación de contrato en parámetros de anonimización de identidad.',
          semanticIntentTag: 'PII_VALIDATION_WARNING',
          contextMetadataSnapshot: Object.freeze({
            validationIssuesCollection: Object.freeze(validationResultSnapshot.error.flatten()),
          }),
        });

        return MaskedIdentityLiteralSchema.parse('IDENTITY_PROTECTION_FAULT');
      }

      const { rawIdentityLiteral, maskingStrategyLiteral } = validationResultSnapshot.data;
      const trimmedInputLiteral = rawIdentityLiteral.trim();

      if (trimmedInputLiteral.length === 0) {
        return MaskedIdentityLiteralSchema.parse('PROTECTED_SENSITIVE_DATA');
      }

      const normalizedInputLiteral = trimmedInputLiteral.toUpperCase();
      const executeMaskingAction = MASKING_STRATEGIES_MAPPING[maskingStrategyLiteral];
      const anonymizedIdentityResultLiteral = executeMaskingAction(normalizedInputLiteral);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'DEBUG',
        moduleIdentifierLiteral: MASKING_ORCHESTRATOR_IDENTIFIER,
        operationCodeLiteral: PRIVACY_SHIELD_APPLIED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Protocolo LGPD aplicado exitosamente mediante estrategia [${maskingStrategyLiteral}].`,
        semanticIntentTag: 'PII_PROTECTION_ENFORCEMENT',
        contextMetadataSnapshot: Object.freeze({
          maskingStrategyLiteral,
        }),
      });

      return MaskedIdentityLiteralSchema.parse(anonymizedIdentityResultLiteral);
    },
  );
};

/**
 * @deprecated Utilizar `MaskCitizenIdentity` bajo el estándar OEDP-V18.1.
 */
export const MaskSovereignIdentity = MaskCitizenIdentity;
