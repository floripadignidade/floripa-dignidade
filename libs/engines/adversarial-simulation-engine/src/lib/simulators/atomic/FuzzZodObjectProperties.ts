/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/simulators/atomic/FuzzZodObjectProperties.ts
 * @section Adversarial Simulators - ZodObject Structural Fuzzer (Atom)
 * @description Átomo de lógica pura encargado de desenvolver esquemas compuestos
 * (`ZodReadonly`, `ZodOptional`, `ZodNullable`, `ZodDefault`), sintetizar un objeto
 * base válido para esquemas `ZodObject` e inyectar cada vector adversario propiedad
 * por propiedad para erradicar falsos negativos estructurales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Caso estructural generado para fuzzing de un esquema objeto o compuesto.
 */
export interface IStructuralFuzzCase {
  readonly targetLabelLiteral: string;
  readonly schemaUnderTest: z.ZodTypeAny;
  readonly candidateInputSnapshot: unknown;
}

const MAX_SCHEMA_UNWRAP_DEPTH_QUANTITY = 8;

const isZodObjectSchemaAction = (
  schemaInstance: z.ZodTypeAny,
): schemaInstance is z.ZodObject<z.ZodRawShape> => schemaInstance instanceof z.ZodObject;

const isZodEnumSchemaAction = (
  schemaInstance: z.ZodTypeAny,
): schemaInstance is z.ZodEnum<[string, ...string[]]> => schemaInstance instanceof z.ZodEnum;

const unwrapZodSchemaAction = (schemaInstance: z.ZodTypeAny): z.ZodTypeAny => {
  let currentSchema: z.ZodTypeAny = schemaInstance;

  for (let depthIndex = 0; depthIndex < MAX_SCHEMA_UNWRAP_DEPTH_QUANTITY; depthIndex += 1) {
    if (currentSchema instanceof z.ZodReadonly) {
      currentSchema = currentSchema.unwrap();
      continue;
    }
    if (currentSchema instanceof z.ZodOptional) {
      currentSchema = currentSchema.unwrap();
      continue;
    }
    if (currentSchema instanceof z.ZodNullable) {
      currentSchema = currentSchema.unwrap();
      continue;
    }
    if (currentSchema instanceof z.ZodDefault) {
      currentSchema = currentSchema.removeDefault();
      continue;
    }
    break;
  }

  return currentSchema;
};

const synthesizeBaselineStringLiteral = (stringSchema: z.ZodString): string => {
  if (stringSchema.isUUID) {
    return globalThis.crypto.randomUUID();
  }
  if (stringSchema.isEmail) {
    return 'audit@floripadignidade.org';
  }
  if (stringSchema.isURL) {
    return 'https://floripadignidade.org';
  }
  if (stringSchema.isDatetime) {
    return new Date().toISOString();
  }

  const minimumLengthQuantity = stringSchema.minLength ?? 3;
  const baseTextLiteral = 'nominal_baseline_input';
  return baseTextLiteral.length >= minimumLengthQuantity
    ? baseTextLiteral
    : baseTextLiteral.padEnd(minimumLengthQuantity, '_');
};

const synthesizeBaselineNumberNumeric = (numberSchema: z.ZodNumber): number => {
  const minValueNumeric = numberSchema.minValue ?? 0;
  const maxValueNumeric = numberSchema.maxValue ?? Math.max(minValueNumeric, 1);
  return minValueNumeric <= 0 && maxValueNumeric >= 0 ? 0 : minValueNumeric;
};

const synthesizeScalarBaselineAction = (
  unwrappedSchema: z.ZodTypeAny,
): { readonly isMatchedBoolean: boolean; readonly valueSnapshot: unknown } => {
  if (unwrappedSchema instanceof z.ZodString) {
    return {
      isMatchedBoolean: true,
      valueSnapshot: synthesizeBaselineStringLiteral(unwrappedSchema),
    };
  }
  if (unwrappedSchema instanceof z.ZodNumber) {
    return {
      isMatchedBoolean: true,
      valueSnapshot: synthesizeBaselineNumberNumeric(unwrappedSchema),
    };
  }
  if (unwrappedSchema instanceof z.ZodBoolean) {
    return { isMatchedBoolean: true, valueSnapshot: false };
  }
  if (isZodEnumSchemaAction(unwrappedSchema)) {
    return { isMatchedBoolean: true, valueSnapshot: unwrappedSchema.options[0] };
  }
  return { isMatchedBoolean: false, valueSnapshot: undefined };
};

const synthesizeBaselineObjectAction = (
  objectSchema: z.ZodObject<z.ZodRawShape>,
  depthQuantity: number,
): Record<string, unknown> => {
  const baselineRecord: Record<string, unknown> = {};

  for (const [propertyNameLiteral, propertySchema] of Object.entries(objectSchema.shape)) {
    baselineRecord[propertyNameLiteral] = synthesizeBaselineValueAction(
      propertySchema,
      depthQuantity + 1,
    );
  }

  return baselineRecord;
};

const synthesizeBaselineValueAction = (
  propertySchema: z.ZodTypeAny,
  depthQuantity = 0,
): unknown => {
  if (depthQuantity > 4) {
    return 'baseline_value';
  }
  if (propertySchema instanceof z.ZodNullable) {
    return null;
  }
  if (propertySchema instanceof z.ZodOptional) {
    return undefined;
  }

  const unwrappedSchema = unwrapZodSchemaAction(propertySchema);
  const scalarOutcome = synthesizeScalarBaselineAction(unwrappedSchema);
  if (scalarOutcome.isMatchedBoolean) {
    return scalarOutcome.valueSnapshot;
  }

  if (unwrappedSchema instanceof z.ZodArray) {
    return [];
  }
  if (unwrappedSchema instanceof z.ZodRecord) {
    return {};
  }
  if (isZodObjectSchemaAction(unwrappedSchema)) {
    return synthesizeBaselineObjectAction(unwrappedSchema, depthQuantity);
  }

  return undefined;
};

/**
 * Construye casos de fuzzing estructurales para un esquema objetivo y un payload dado.
 * Si el esquema es un `ZodObject`, muta cada propiedad individualmente sobre un objeto base
 * válido (o directamente sobre cada subesquema si existen restricciones personalizadas).
 *
 * @param targetApparatusLiteral - Identificador técnico del esquema bajo prueba.
 * @param targetSchemaInstance - Esquema Zod objetivo (escalar u objeto compuesto).
 * @param injectedWeaponPayload - Payload adversario del arsenal.
 * @returns {IStructuralFuzzCase[]} Lista de casos de prueba estructurales a evaluar.
 */
export const BuildStructuralFuzzCasesAction = (
  targetApparatusLiteral: string,
  targetSchemaInstance: z.ZodTypeAny,
  injectedWeaponPayload: unknown,
): IStructuralFuzzCase[] => {
  const fuzzCasesCollection: IStructuralFuzzCase[] = [
    {
      targetLabelLiteral: targetApparatusLiteral,
      schemaUnderTest: targetSchemaInstance,
      candidateInputSnapshot: injectedWeaponPayload,
    },
  ];

  const unwrappedRootSchema = unwrapZodSchemaAction(targetSchemaInstance);
  if (!isZodObjectSchemaAction(unwrappedRootSchema)) {
    return fuzzCasesCollection;
  }

  const baselineObjectSnapshot = synthesizeBaselineObjectAction(unwrappedRootSchema, 0);
  const isBaselineValidBoolean = targetSchemaInstance.safeParse(baselineObjectSnapshot).success;

  for (const [propertyNameLiteral, propertySchema] of Object.entries(unwrappedRootSchema.shape)) {
    const propertyTargetLabelLiteral = `${targetApparatusLiteral}.${propertyNameLiteral}`;
    fuzzCasesCollection.push(
      isBaselineValidBoolean
        ? {
            targetLabelLiteral: propertyTargetLabelLiteral,
            schemaUnderTest: targetSchemaInstance,
            candidateInputSnapshot: {
              ...baselineObjectSnapshot,
              [propertyNameLiteral]: injectedWeaponPayload,
            },
          }
        : {
            targetLabelLiteral: propertyTargetLabelLiteral,
            schemaUnderTest: propertySchema,
            candidateInputSnapshot: injectedWeaponPayload,
          },
    );
  }

  return fuzzCasesCollection;
};
