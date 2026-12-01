/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/simulators/ExecuteAdversarialFuzzing.ts
 * @section Adversarial Simulators - In-Memory Schema Fuzzing Engine (Atom)
 * @description Simulador de seguridad ofensiva en memoria encargado de inyectar
 * vectores de ataque contra esquemas escalares y propiedades internas de `ZodObject`
 * sin tocar red real, detectando aceptaciones indebidas y excepciones no controladas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ZodTypeAny } from 'zod';

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IAdversarialPayload } from '../generators/schemas/AdversarialPayload.schema';
import {
  AdversarialVulnerabilitySchema,
  type IAdversarialVulnerability,
  type TAdversarialAttackCategory,
  type TThreatSeverityLevel,
} from '../schemas/AdversarialVulnerability.schema';
import { BuildStructuralFuzzCasesAction } from './atomic/FuzzZodObjectProperties';

const FUZZER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'ADVERSARIAL_SCHEMA_FUZZER',
);
const FUZZING_TRACE_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_ADVERSARIAL_SCHEMA_FUZZING',
);
const BREACH_DETECTED_CODE: OperationCode = OperationCodeSchema.parse(
  'ADVERSARIAL_SCHEMA_BREACH_DETECTED',
);
const DEFENSES_HELD_CODE: OperationCode = OperationCodeSchema.parse(
  'ADVERSARIAL_SCHEMA_DEFENSES_HELD',
);

/**
 * Contrato inmutable de entrada para ejecutar fuzzing estructural contra un esquema Zod.
 */
export interface IExecuteAdversarialFuzzingParameters {
  readonly targetApparatusIdentifierLiteral: string;
  readonly targetSchemaInstance?: ZodTypeAny;
  /** @deprecated Utilizar `targetSchemaInstance` en nuevas llamadas. */
  readonly targetAduanaSchema?: ZodTypeAny;
  readonly adversarialWeaponsCollection: readonly IAdversarialPayload[];
  readonly correlationIdentifier?: string;
}

const inferAttackCategoryFromWeapon = (
  weaponSnapshot: IAdversarialPayload,
): TAdversarialAttackCategory => {
  const descriptionLowerLiteral = weaponSnapshot.attackTechniqueDescriptionLiteral.toLowerCase();

  if (descriptionLowerLiteral.includes('sql') || descriptionLowerLiteral.includes('jsonb')) {
    return 'SQL_INJECTION';
  }
  if (descriptionLowerLiteral.includes('script') || descriptionLowerLiteral.includes('xss')) {
    return 'CROSS_SITE_SCRIPTING';
  }
  return 'SCHEMA_BYPASS_MUTATION';
};

const recordBreachVulnerabilityAction = (
  targetLabelLiteral: string,
  threatSeverityLevel: TThreatSeverityLevel,
  attackCategory: TAdversarialAttackCategory,
  injectedPayloadSnapshot: unknown,
  systemResponseSnapshot: unknown,
  remediationSuggestionLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): IAdversarialVulnerability => {
  const vulnerabilitySnapshot = AdversarialVulnerabilitySchema.parse({
    vulnerabilityIdentifier: globalThis.crypto.randomUUID(),
    targetApparatusLiteral: targetLabelLiteral,
    threatSeverityLevel,
    attackCategory,
    injectedPayloadSnapshot,
    systemResponseSnapshot,
    remediationSuggestionLiteral,
    detectionTimestampISO: new Date().toISOString(),
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: vulnerabilitySnapshot.detectionTimestampISO,
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: FUZZER_MODULE_IDENTIFIER,
    operationCodeLiteral: BREACH_DETECTED_CODE,
    correlationIdentifier,
    messageContentLiteral: `Brecha detectada en validador Zod [${targetLabelLiteral}].`,
    semanticIntentTag: 'ADVERSARIAL_BREACH_DETECTED',
    contextMetadataSnapshot: Object.freeze({
      targetApparatusLiteral: targetLabelLiteral,
      attackCategory: vulnerabilitySnapshot.attackCategory,
      threatSeverityLevel: vulnerabilitySnapshot.threatSeverityLevel,
    }),
  });

  return Object.freeze(vulnerabilitySnapshot);
};

const evaluateWeaponCasesAction = (
  targetApparatusLiteral: string,
  targetSchemaInstance: ZodTypeAny,
  weaponSnapshot: IAdversarialPayload,
  correlationIdentifier: CorrelationIdentifier,
): IAdversarialVulnerability[] => {
  const detectedInWeaponCollection: IAdversarialVulnerability[] = [];
  const fuzzCasesCollection = BuildStructuralFuzzCasesAction(
    targetApparatusLiteral,
    targetSchemaInstance,
    weaponSnapshot.maliciousPayloadContentSnapshot,
  );

  for (const fuzzCaseSnapshot of fuzzCasesCollection) {
    try {
      const parseResult = fuzzCaseSnapshot.schemaUnderTest.safeParse(
        fuzzCaseSnapshot.candidateInputSnapshot,
      );
      if (parseResult.success) {
        detectedInWeaponCollection.push(
          recordBreachVulnerabilityAction(
            fuzzCaseSnapshot.targetLabelLiteral,
            weaponSnapshot.intrinsicThreatSeverityLevel,
            inferAttackCategoryFromWeapon(weaponSnapshot),
            fuzzCaseSnapshot.candidateInputSnapshot,
            parseResult.data,
            'Restringir el esquema Zod con validaciones estrictas de formato, rango o regex segura.',
            correlationIdentifier,
          ),
        );
      }
    } catch (caughtParseError: unknown) {
      const errorTraceLiteral =
        caughtParseError instanceof Error ? caughtParseError.message : String(caughtParseError);
      detectedInWeaponCollection.push(
        recordBreachVulnerabilityAction(
          fuzzCaseSnapshot.targetLabelLiteral,
          'MODERATE_FLAW',
          'SCHEMA_BYPASS_MUTATION',
          fuzzCaseSnapshot.candidateInputSnapshot,
          errorTraceLiteral,
          'Proteger transformadores/refinamientos Zod contra excepciones no controladas en tiempo de parseo.',
          correlationIdentifier,
        ),
      );
    }
  }

  return detectedInWeaponCollection;
};

/**
 * Ejecuta una simulación adversaria en memoria sobre un esquema Zod escalar o `ZodObject`.
 *
 * @param parametersSnapshot - Aparato objetivo, esquema Zod, arsenal de payloads y correlación.
 * @returns {Promise<IAdversarialVulnerability[]>} Colección de vulnerabilidades confirmadas.
 */
export const ExecuteAdversarialFuzzing = async (
  parametersSnapshot: IExecuteAdversarialFuzzingParameters,
): Promise<IAdversarialVulnerability[]> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot.correlationIdentifier,
  );
  const resolvedSchemaInstance =
    parametersSnapshot.targetSchemaInstance ?? parametersSnapshot.targetAduanaSchema;

  return await TraceExecutionTime(
    FUZZER_MODULE_IDENTIFIER,
    FUZZING_TRACE_CODE,
    correlationIdentifier,
    async (): Promise<IAdversarialVulnerability[]> => {
      if (!resolvedSchemaInstance) {
        return [];
      }

      const detectedVulnerabilitiesCollection: IAdversarialVulnerability[] = [];

      for (const weaponSnapshot of parametersSnapshot.adversarialWeaponsCollection) {
        const weaponFindingsCollection = evaluateWeaponCasesAction(
          parametersSnapshot.targetApparatusIdentifierLiteral,
          resolvedSchemaInstance,
          weaponSnapshot,
          correlationIdentifier,
        );
        detectedVulnerabilitiesCollection.push(...weaponFindingsCollection);
      }

      if (detectedVulnerabilitiesCollection.length === 0) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: FUZZER_MODULE_IDENTIFIER,
          operationCodeLiteral: DEFENSES_HELD_CODE,
          correlationIdentifier,
          messageContentLiteral: `Defensas nominales en [${parametersSnapshot.targetApparatusIdentifierLiteral}].`,
          semanticIntentTag: 'ADVERSARIAL_DEFENSES_HELD',
          contextMetadataSnapshot: Object.freeze({
            targetApparatusLiteral: parametersSnapshot.targetApparatusIdentifierLiteral,
            testedWeaponsQuantity: parametersSnapshot.adversarialWeaponsCollection.length,
          }),
        });
      }

      return detectedVulnerabilitiesCollection;
    },
  );
};
