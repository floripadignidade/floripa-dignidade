/**
 * @file AriaContract.schema.ts
 * @section Shared UI Contracts - WAI-ARIA Accessibility Contracts
 * @description Contrato estructural de atributos WAI-ARIA para tecnologías asistivas
 * en componentes de interfaz ciudadana.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 40500 / W3C WAI-ARIA (WCAG 2.2 AAA), ISO/IEC 11179.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name AriaAttributesSchema
 * @description Contrato inmutable de atributos de accesibilidad WAI-ARIA.
 */
export const AriaAttributesSchema = z
  .object({
    accessibilityLabelLiteral: z.string().optional().describe('Equivalente a aria-label.'),
    accessibilityDescribedByReference: z
      .string()
      .optional()
      .describe('Equivalente a aria-describedby.'),
    isAccessibilityHiddenBoolean: z.boolean().optional().describe('Equivalente a aria-hidden.'),
    semanticRoleLiteral: z.string().optional().describe('Rol semántico WAI-ARIA.'),
    ariaControlsReference: z
      .string()
      .optional()
      .describe('Identificador del elemento controlado (aria-controls).'),
    isAriaExpandedBoolean: z
      .boolean()
      .optional()
      .describe('Indica el estado de expansión del control (aria-expanded).'),
  })
  .readonly()
  .describe('Configuración inmutable de atributos de accesibilidad WAI-ARIA.');

export type IAriaAttributes = z.infer<typeof AriaAttributesSchema>;
