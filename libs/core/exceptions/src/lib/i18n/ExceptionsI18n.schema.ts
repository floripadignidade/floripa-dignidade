/**
 * @file libs/core/exceptions/src/lib/i18n/ExceptionsI18n.schema.ts
 * @section Exception Contracts - Linguistic Integrity Schema
 * @description Define el contrato estructural inmutable para los diccionarios de
 * traducción del módulo de excepciones. Garantiza cobertura completa y paridad
 * para los 10 códigos operativos de `ErrorCodeSchema` antes de compilar con Weaver.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name ExceptionsLinguisticDictionarySchema
 * @description Contrato de validación para los diccionarios JSON del módulo de excepciones.
 * Exige cobertura 1:1 de todos los códigos nominales definidos en `ErrorCodeSchema`.
 */
export const ExceptionsLinguisticDictionarySchema = z
  .object({
    /**
     * Mapeo de Mensajes de Error Localizados.
     * Cada llave corresponde exactamente a un literal del catálogo `ErrorCodeSchema`.
     */
    localizedErrorMessagesMapping: z
      .object({
        VALIDATION_FAILED: z
          .string()
          .min(1)
          .describe('Mensaje emitido cuando los datos fallan la validación de esquema Zod.'),

        UNAUTHORIZED_ACCESS: z
          .string()
          .min(1)
          .describe('Mensaje emitido ante violaciones de jerarquía de autoridad (RBAC).'),

        INTERNAL_SYSTEM_FAILURE: z
          .string()
          .min(1)
          .describe('Mensaje genérico de resiliencia ante fallos internos de infraestructura.'),

        RESOURCE_NOT_FOUND: z
          .string()
          .min(1)
          .describe('Mensaje emitido cuando una entidad solicitada no existe en persistencia.'),

        EXTERNAL_SERVICE_TIMEOUT: z
          .string()
          .min(1)
          .describe(
            'Mensaje emitido ante latencias críticas en proveedores externos (Resend/Meta/Supabase).',
          ),

        INFRASTRUCTURE_BOOTSTRAP_FAULT: z
          .string()
          .min(1)
          .describe(
            'Mensaje emitido ante fallo preventivo de configuración al iniciar el sistema.',
          ),

        CRYPTOGRAPHIC_SIGNATURE_MISMATCH: z
          .string()
          .min(1)
          .describe('Mensaje emitido cuando la firma criptográfica HMAC/webhook es inválida.'),

        PAYLOAD_TOO_LARGE: z
          .string()
          .min(1)
          .describe('Mensaje emitido cuando el volumen de carga útil excede la cuota permitida.'),

        RATE_LIMIT_EXCEEDED: z
          .string()
          .min(1)
          .describe('Mensaje emitido al superar el límite permitido de solicitudes por ventana.'),

        CONFLICT_DUPLICATE_RESOURCE: z
          .string()
          .min(1)
          .describe(
            'Mensaje emitido ante conflicto de unicidad o recurso duplicado en persistencia.',
          ),
      })
      .readonly(),
  })
  .readonly();

/** Interfaz inmutable del diccionario lingüístico para el compilador Weaver. */
export type IExceptionsLinguisticDictionary = z.infer<typeof ExceptionsLinguisticDictionarySchema>;
