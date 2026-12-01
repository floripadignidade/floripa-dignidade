/**
 * @file GlobalBrandLogo.schema.ts
 * @section Shared UI Contracts - Global Brand Logo Contract
 * @description Contrato estructural para el logotipo institucional de Floripa Dignidade,
 * combinando dimensiones, variante cromática y etiquetas de accesibilidad con `UiPrimitivesBaseSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ADR 0029, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';
import { UiPrimitivesBaseSchema } from './UiPrimitives.schema';

/**
 * @name GlobalBrandLogoPropertiesSchema
 * @description Validador contractual para las propiedades del componente de logotipo institucional.
 */
export const GlobalBrandLogoPropertiesSchema = z
  .object({
    imageWidthPixelQuantity: z
      .number()
      .default(180)
      .describe('Ancho renderizado del logotipo en píxeles.'),
    imageHeightPixelQuantity: z
      .number()
      .default(60)
      .describe('Altura renderizada del logotipo en píxeles.'),
    isNavigationLinkEnabledBoolean: z
      .boolean()
      .default(true)
      .describe('Indica si el logotipo actúa como enlace de retorno hacia la página principal.'),
    visualVariantLiteral: z
      .enum(['STANDARD', 'MONOCHROME_WHITE'])
      .default('STANDARD')
      .describe('Variante cromática del activo gráfico según contraste del contenedor.'),
    labels: z
      .object({
        logoAlternativeTextLiteral: z
          .string()
          .min(1)
          .describe('Texto alternativo descriptivo del logotipo para lectores de pantalla.'),
        navigationAriaLabelLiteral: z
          .string()
          .min(1)
          .describe('Etiqueta WAI-ARIA del enlace de navegación institucional.'),
      })
      .readonly()
      .describe('Etiquetas accesibles localizadas del logotipo institucional.'),
  })
  .merge(UiPrimitivesBaseSchema)
  .readonly()
  .describe('Contrato inmutable de propiedades para el componente GlobalBrandLogo.');

export type IGlobalBrandLogoProperties = z.infer<typeof GlobalBrandLogoPropertiesSchema>;
