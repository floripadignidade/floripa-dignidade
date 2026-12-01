/**
 * @file CompositeUi.schema.ts
 * @section Shared UI Contracts - Composition Orchestration Schema
 * @description Contratos estructurales para composición de organismos visuales,
 * variantes de contenedor, estados de interacción y visibilidad responsiva.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name VisualLayoutVariantSchema
 * @description Variantes tipadas de disposición visual de contenedores de interfaz.
 */
export const VisualLayoutVariantSchema = z
  .enum([
    'STANDARD_CONTAINER',
    'FULL_STRETCH_WIDTH',
    'NARROW_READING_COLUMN',
    'DYNAMIC_GRID_SYSTEM',
  ])
  .describe('Variante estructural de disposición de ancho y grilla del contenedor.');

/**
 * @name InteractionStateSchema
 * @description Banderas inmutables del ciclo de estado de interacción de un organismo UI.
 */
export const InteractionStateSchema = z
  .object({
    isProcessingLoadingBoolean: z
      .boolean()
      .default(false)
      .describe('Indica si el componente ejecuta una operación asíncrona en curso.'),
    isExecutionErrorDetectedBoolean: z
      .boolean()
      .default(false)
      .describe('Indica si ocurrió un fallo controlado que requiere retroalimentación visual.'),
    isDataContentMissingBoolean: z
      .boolean()
      .default(false)
      .describe('Indica si la colección de datos subyacente se encuentra vacía.'),
  })
  .readonly()
  .describe('Estado inmutable de carga, error y ausencia de contenido en interfaz.');

/**
 * @name ResponsiveVisibilitySchema
 * @description Reglas inmutables de visibilidad adaptativa por rango de dispositivo.
 */
export const ResponsiveVisibilitySchema = z
  .object({
    isMobileVisibleBoolean: z
      .boolean()
      .default(true)
      .describe('Controla la visibilidad del componente en resoluciones móviles.'),
    isTabletVisibleBoolean: z
      .boolean()
      .default(true)
      .describe('Controla la visibilidad del componente en resoluciones intermedias (tablet).'),
    isDesktopVisibleBoolean: z
      .boolean()
      .default(true)
      .describe('Controla la visibilidad del componente en resoluciones de escritorio.'),
  })
  .readonly()
  .describe('Configuración inmutable de visibilidad responsiva por punto de ruptura.');

/**
 * @name CompositeUiSchema
 * @description Contrato maestro inmutable de composición para organismos complejos.
 */
export const CompositeUiSchema = z
  .object({
    visualLayoutVariant: VisualLayoutVariantSchema.default('STANDARD_CONTAINER').describe(
      'Disposición visual aplicada al organismo.',
    ),
    interactionStates: InteractionStateSchema.optional().describe(
      'Estados de interacción opcionales asociados al organismo.',
    ),
    responsiveVisibility: ResponsiveVisibilitySchema.optional().describe(
      'Reglas opcionales de visibilidad responsiva.',
    ),
  })
  .readonly()
  .describe('Contrato inmutable de orquestación para composición de organismos UI.');

export type ICompositeUi = z.infer<typeof CompositeUiSchema>;
