/**
 * @file libs/modules/territorial-engine/src/lib/i18n/TerritorialEngineI18n.schema.ts
 * @section Territorial Contracts - Linguistic Integrity Schema (SSOT)
 * @description Contrato Zod inmutable para validar los diccionarios de traducción del módulo
 * de inteligencia territorial (`@floripa-dignidade/territorial-engine`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const createRequiredTranslationLiteralSchema = (semanticDescriptionLiteral: string) =>
  z
    .string()
    .trim()
    .min(1, { message: 'TERRITORIAL_ENGINE_I18N_EMPTY_TRANSLATION_LITERAL' })
    .describe(semanticDescriptionLiteral);

/**
 * Esquema maestro inmutable para los diccionarios del módulo territorial.
 */
export const TerritorialEngineI18nSchema = z
  .object({
    logs: z
      .object({
        IBGE_CONNECTION_ERROR: createRequiredTranslationLiteralSchema(
          'Registro emitido ante fallo de conexión con los servidores de datos abiertos del IBGE.',
        ),
        SYNC_NOMINAL: createRequiredTranslationLiteralSchema(
          'Confirmación de sincronización territorial completada con éxito.',
        ),
        DATA_NORMALIZED: createRequiredTranslationLiteralSchema(
          'Confirmación de normalización de datos del IBGE al estándar institucional.',
        ),
      })
      .readonly()
      .describe('Catálogo de trazas operativas del módulo territorial.'),

    errors: z
      .object({
        MUNICIPALITY_NOT_FOUND: createRequiredTranslationLiteralSchema(
          'Error emitido cuando el municipio solicitado no existe en el catálogo del IBGE.',
        ),
        PERSISTENCE_FAULT: createRequiredTranslationLiteralSchema(
          'Error emitido al fallar la persistencia de entidades territoriales en PostgreSQL.',
        ),
        ADN_CORRUPTION: createRequiredTranslationLiteralSchema(
          'Error emitido cuando el formato devuelto por el IBGE incumple el contrato vigente.',
        ),
      })
      .readonly()
      .describe('Catálogo de mensajes de error estructural del módulo territorial.'),
  })
  .readonly()
  .describe('Contrato lingüístico integral del módulo de inteligencia territorial.');

export type ITerritorialEngineI18n = z.infer<typeof TerritorialEngineI18nSchema>;
