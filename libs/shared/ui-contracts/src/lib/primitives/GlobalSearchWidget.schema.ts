/**
 * @file libs/shared/ui-contracts/src/lib/primitives/GlobalSearchWidget.schema.ts
 * @section UI Contracts - Search Widget Properties Schema
 * @description Contrato Zod inmutable para el widget ciudadano de búsqueda con soporte de
 * idioma activo (`activeLocaleIdentifier`) y textos por defecto en portugués (`pt-BR`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { UiPrimitivesBaseSchema } from './UiPrimitives.schema';

/**
 * Contrato de validación inmutable para las propiedades de `GlobalSearchWidget`.
 */
export const GlobalSearchWidgetPropertiesSchema = UiPrimitivesBaseSchema.extend({
  placeholderLabelLiteral: z
    .string()
    .trim()
    .min(1)
    .default('O que você está procurando?')
    .describe('Texto guía mostrado en el campo de búsqueda.'),
  searchingFeedbackLabelLiteral: z
    .string()
    .trim()
    .min(1)
    .default('Buscando...')
    .describe('Mensaje accesible emitido mientras consulta el motor de búsqueda.'),
  keyboardShortcutBadgeLiteral: z
    .string()
    .trim()
    .min(1)
    .max(12)
    .default('Ctrl+K')
    .describe('Etiqueta visual del atajo rápido de teclado.'),
  searchAriaLabelLiteral: z
    .string()
    .trim()
    .min(1)
    .default('Pesquisar no portal Floripa Dignidade')
    .describe('Etiqueta accesible para lectores de pantalla en el campo de búsqueda.'),
  activeLocaleIdentifier: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .optional()
    .describe('Código BCP 47 activo del portal para filtrar resultados localizados.'),
  onSearchQueryChanged: z
    .custom<(searchQueryLiteral: string) => void>()
    .optional()
    .describe('Callback invocado cuando el ciudadano actualiza el texto de búsqueda.'),
}).readonly();

export type IGlobalSearchWidgetPropertiesInput = z.input<typeof GlobalSearchWidgetPropertiesSchema>;
export type IGlobalSearchWidgetProperties = z.infer<typeof GlobalSearchWidgetPropertiesSchema>;
