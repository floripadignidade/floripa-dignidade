/**
 * @file libs/core/analytics/src/lib/i18n/AnalyticsI18n.schema.ts
 * @section Analytics Contracts - Linguistic Integrity Schema
 * @description Contrato estructural para los diccionarios de traducción del módulo de analítica.
 * Garantiza que las trazas operativas y mensajes de contingencia en `pt-BR.json`,
 * `es-ES.json` y `en-US.json` cumplan paridad estricta bajo `ADR 0030`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y BCP 47 (ADR 0030).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Esquema estructural inmutable para el diccionario de traducciones de analítica.
 */
export const AnalyticsI18nSchema = z
  .object({
    errors: z
      .object({
        ADN_CORRUPTO: z
          .string()
          .describe('Mensaje de error cuando un evento de usuario falla la validación de esquema.'),

        PERDIDA_CONEXION: z
          .string()
          .describe('Mensaje de advertencia cuando falla la sincronización con el bus de eventos.'),
      })
      .readonly(),

    logs: z
      .object({
        EVENTO_CAPTURADO: z
          .string()
          .describe('Confirmación de que un pulso de interacción ha sido procesado con éxito.'),
      })
      .readonly(),
  })
  .describe('Diccionario lingüístico validado del módulo de analítica.')
  .readonly();

/**
 * Tipo inferido del diccionario de analítica para el compilador lingüístico Weaver.
 */
export type IAnalyticsI18n = z.infer<typeof AnalyticsI18nSchema>;
