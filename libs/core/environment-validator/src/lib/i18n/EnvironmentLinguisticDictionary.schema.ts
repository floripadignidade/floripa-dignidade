/**
 * @file libs/core/environment-validator/src/lib/i18n/EnvironmentLinguisticDictionary.schema.ts
 * @section Environment Configuration - Linguistic Integrity Schema
 * @description Define el contrato estructural para los diccionarios de traducción
 * de la auditoría de infraestructura. Garantiza que las trazas SRE y mensajes
 * de bloqueo de arranque posean representaciones textuales validadas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y BCP 47 (ADR 0030).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name EnvironmentLinguisticDictionarySchema
 * @description Validador estructural para los diccionarios lingüísticos (JSON) del módulo de entorno.
 * Impide que mensajes críticos de infraestructura sean emitidos sin traducción.
 */
export const EnvironmentLinguisticDictionarySchema = z
  .object({
    /**
     * Colección de señales para trazabilidad operativa (SRE).
     */
    logs: z
      .object({
        INTEGRITY_VIOLATION: z
          .string()
          .describe(
            'Alerta de seguridad emitido cuando el contrato de variables de entorno es inválido.',
          ),

        VERIFICATION_SUCCESS: z
          .string()
          .describe(
            'Confirmación nominal de que todas las credenciales y variables cloud fueron validadas.',
          ),
      })
      .readonly(),

    /**
     * Colección de descripciones para excepciones técnicas.
     */
    errors: z
      .object({
        ENVIRONMENT_ADN_CORRUPT: z
          .string()
          .describe('Mensaje de colapso utilizado en el bloqueo de arranque (Fail-Fast).'),
      })
      .readonly(),
  })
  .readonly();

/**
 * @section Tipo Inferido (Verbatim Module Syntax)
 * Interfaz inalterable para el motor de compilación de internacionalización.
 */
export type IEnvironmentLinguisticDictionary = z.infer<
  typeof EnvironmentLinguisticDictionarySchema
>;
