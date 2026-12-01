/**
 * @file UiPrimitives.schema.ts
 * @section Shared UI Contracts - Atomic Base Schema
 * @description Contrato base de propiedades para componentes atómicos de interfaz.
 * Separa el esquema composable (`UiPrimitivesBaseSchema`) del esquema sellado
 * (`UiPrimitivesSchema`) para permitir `.merge()` y `.extend()` antes de aplicar `.readonly()`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';
import { AriaAttributesSchema } from '../accessibility/AriaContract.schema';

/**
 * @name UiPrimitivesBaseSchema
 * @description Objeto Zod base sin `.readonly()` para composición interna mediante `.merge()` o `.extend()`.
 */
export const UiPrimitivesBaseSchema = z.object({
  technicalIdentifier: z.string().optional().describe('Atributo "id" nativo de HTML.'),
  externalClassName: z.string().optional().describe('Clases CSS externas.'),
  isPolymorphicBoolean: z.boolean().default(false).describe('Soporte para patrón Slot/asChild.'),
  forensicTestIdentifier: z
    .string()
    .optional()
    .describe('Identificador inalterable para verificación E2E (data-testid).'),
  accessibilityConfiguration: AriaAttributesSchema.optional().describe(
    'Configuración opcional de atributos de accesibilidad WAI-ARIA.',
  ),
});

/**
 * @name UiPrimitivesSchema
 * @description Versión sellada e inmutable para consumo externo en componentes visuales.
 */
export const UiPrimitivesSchema = UiPrimitivesBaseSchema.readonly().describe(
  'Contrato base inmutable para componentes primitivos de interfaz.',
);

export type IUiPrimitives = z.infer<typeof UiPrimitivesSchema>;
