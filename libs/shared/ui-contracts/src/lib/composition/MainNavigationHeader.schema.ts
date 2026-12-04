/**
 * @file libs/shared/ui-contracts/src/lib/composition/MainNavigationHeader.schema.ts
 * @section Shared UI Contracts - Main Navigation Header Contracts
 * @description Contratos inmutables para el diccionario (`header.json`) y propiedades
 * de entrada del organismo `GlobalMainNavigationHeader`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ADR 0030, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { GlobalBrandLogoPropertiesSchema } from '../primitives/GlobalBrandLogo.schema';

/**
 * @name MainNavigationHeaderI18nSchema
 * @description Validador contractual trilingüe para rutas y acciones del encabezado principal.
 */
export const MainNavigationHeaderI18nSchema = z
  .object({
    navigationPaths: z
      .object({
        identity: z.string().describe('Etiqueta del enlace hacia identidad institucional.'),
        transparency: z.string().describe('Etiqueta del enlace hacia transparencia activa.'),
        press: z.string().describe('Etiqueta del enlace hacia prensa y boletines.'),
        complaint: z.string().describe('Etiqueta del enlace hacia el canal de denuncia cívica.'),
      })
      .readonly()
      .describe('Colección inmutable de etiquetas para las rutas principales de navegación.'),
    actions: z
      .object({
        donateCallToAction: z.string().describe('Texto del llamado a la acción de apoyo/donación.'),
        searchPlaceholder: z.string().describe('Texto indicativo localizado del buscador.'),
        mobileMenuToggle: z
          .string()
          .describe('Etiqueta accesible para alternar el cajón de navegación móvil.'),
        reportEmergencyLabel: z
          .string()
          .describe('Texto de acción rápida para reporte urgente de derechos humanos.'),
        authModalTriggerLabel: z
          .string()
          .describe('Texto del disparador para iniciar sesión o unirse al portal.'),
      })
      .readonly()
      .describe('Colección inmutable de etiquetas para controles de acción del encabezado.'),
  })
  .readonly()
  .describe('Diccionario inmutable de internacionalización del encabezado de navegación.');

export type IMainNavigationHeaderI18n = z.infer<typeof MainNavigationHeaderI18nSchema>;

/**
 * @name MainNavigationHeaderPropertiesSchema
 * @description Contrato inmutable de propiedades para `GlobalMainNavigationHeader`.
 */
export const MainNavigationHeaderPropertiesSchema = z
  .object({
    activeLocaleIdentifier: z
      .string()
      .trim()
      .min(2)
      .max(16)
      .describe('Código lingüístico BCP 47 activo para rutas localizadas y selector de idioma.'),
    brandLogo: GlobalBrandLogoPropertiesSchema.describe(
      'Configuración y etiquetas accesibles del logotipo institucional.',
    ),
    navigationDictionary: MainNavigationHeaderI18nSchema.describe(
      'Diccionario localizado validado de rutas y acciones del encabezado.',
    ),
  })
  .readonly()
  .describe('Propiedades contractuales inmutables del organismo GlobalMainNavigationHeader.');

export type IMainNavigationHeaderProperties = z.infer<typeof MainNavigationHeaderPropertiesSchema>;
