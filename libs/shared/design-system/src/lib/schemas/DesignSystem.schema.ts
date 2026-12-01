/**
 * @file libs/shared/design-system/src/lib/schemas/DesignSystem.schema.ts
 * @section Shared Design System - Visual Identity Contracts
 * @description Define los contratos estructurales inmutables para los tokens visuales del
 * ecosistema. Implementa tipos nominales (Branded Types) para validar la escala cromática
 * y garantiza el cumplimiento de la norma ISO/IEC 11179 en propiedades de estado y magnitud.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const RawColorHexSchema = z
  .string()
  .trim()
  .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, { message: 'INVALID_COLOR_HEX_FORMAT' })
  .transform((colorHexInputLiteral) => colorHexInputLiteral.toUpperCase());

/**
 * Sello nominal para identificadores de color en formato hexadecimal normalizado.
 */
export const ColorHexSchema = RawColorHexSchema.brand<'ColorHex'>().describe(
  'Representación hexadecimal normalizada en mayúsculas de un token cromático.',
);

export type IColorHex = z.infer<typeof ColorHexSchema>;

/**
 * Catálogo institucional de niveles de escala tipográfica.
 */
export const TypographyScaleSchema = z
  .enum([
    'DISPLAY',
    'HEADING_1',
    'HEADING_2',
    'HEADING_3',
    'BODY_LARGE',
    'BODY_DEFAULT',
    'BODY_SMALL',
    'CAPTION',
  ])
  .describe('Catálogo institucional de niveles de escala tipográfica.');

/**
 * Contrato maestro de Única Fuente de Verdad (SSOT) para el sistema visual institucional.
 */
export const DesignSystemSchema = z
  .object({
    schemaVersion: z
      .string()
      .default('1.3.1')
      .describe('Versión técnica del contrato visual para control de migraciones.'),

    themeMode: z
      .enum(['LIGHT', 'DARK', 'SYSTEM'])
      .default('SYSTEM')
      .describe('Modo de visualización activo en la interfaz.'),

    tokens: z
      .object({
        colorPalette: z
          .object({
            brandPrimary: ColorHexSchema,
            brandSecondary: ColorHexSchema,
            actionCall: ColorHexSchema,
            actionHover: ColorHexSchema,
            backgroundPage: ColorHexSchema,
            surfaceCard: ColorHexSchema,
            surfaceOverlay: ColorHexSchema,
            statusError: ColorHexSchema,
            statusSuccess: ColorHexSchema,
            statusWarning: ColorHexSchema,
            statusInfo: ColorHexSchema,
            neutralText: ColorHexSchema,
            neutralMuted: ColorHexSchema,
          })
          .readonly()
          .describe('Paleta cromática institucional sellada contra mutaciones.'),

        spacingSystem: z
          .object({
            baseUnitQuantity: z
              .number()
              .default(4)
              .describe('Unidad base de la grilla en píxeles (4px estándar).'),
            containerMaxWidthQuantity: z
              .number()
              .default(1280)
              .describe('Ancho máximo permitido para contenedores estándar.'),
          })
          .readonly()
          .describe('Sistema métrico de espaciado y contenedores.'),

        typographyHierarchy: z
          .object({
            fontFamilyPrimary: z
              .string()
              .describe('Fuente principal para lectura y cuerpo de datos.'),
            fontFamilySecondary: z
              .string()
              .describe('Fuente secundaria para titulares e identidad.'),
            baseLineHeightNumeric: z
              .number()
              .default(1.5)
              .describe('Multiplicador de altura de línea para legibilidad WCAG.'),
          })
          .readonly()
          .describe('Jerarquía tipográfica institucional.'),
      })
      .readonly()
      .describe('Colección inmutable de tokens cromáticos, métricos y tipográficos.'),

    accessibilityStandard: z
      .object({
        isReducedMotionEnabledBoolean: z
          .boolean()
          .default(false)
          .describe('Bandera para suprimir animaciones pesadas según preferencia del usuario.'),
        isHighContrastEnabledBoolean: z
          .boolean()
          .default(false)
          .describe('Bandera para activar la paleta de contraste forzado.'),
        minimumTouchAreaSizeQuantity: z
          .number()
          .default(44)
          .describe('Tamaño mínimo de áreas interactivas en píxeles (WCAG 2.2).'),
      })
      .readonly()
      .describe('Parámetros de accesibilidad WAI-ARIA e ISO/IEC 40500.'),
  })
  .describe('Configuración integral validada e inmutable del sistema de diseño.')
  .readonly();

export type IDesignSystem = z.infer<typeof DesignSystemSchema>;
