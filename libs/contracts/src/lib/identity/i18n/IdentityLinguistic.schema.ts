/**
 * @file libs/contracts/src/lib/identity/i18n/IdentityLinguistic.schema.ts
 * @section User Management & Identity - Linguistic Integrity Contracts
 * @description Define el contrato estructural para los diccionarios del dominio de identidad.
 * Garantiza que cada mensaje de error, rol de autoridad y señal operativa posea
 * una representación validada e inmutable para la interfaz y los sistemas de auditoría.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name IdentityLinguisticDictionarySchema
 * @description Contrato Zod inmutable para validar los diccionarios del dominio de identidad.
 */
export const IdentityLinguisticDictionarySchema = z
  .object({
    /** @domain 1: DESCRIPCIONES TÉCNICAS (Metadata) */
    metadataDescriptions: z
      .object({
        FULL_NAME_LABEL: z.string(),
        EMAIL_ADDRESS_LABEL: z.string(),
        AVATAR_IMAGE_LABEL: z.string(),
        TRUST_LEVEL_LABEL: z.string(),
      })
      .readonly(),

    /** @domain 2: SEÑALES OPERATIVAS (SRE Logs) */
    operationalSignals: z
      .object({
        AUTHORITY_SYNCHRONIZATION_SUCCESS: z
          .string()
          .describe('Confirmación de grabación del peso bayesiano en el Ledger Primario.'),
      })
      .readonly(),

    /** @domain 3: MENSAJES DE EXCEPCIÓN (Standard Errors) */
    exceptionMessages: z
      .object({
        INVALID_AVATAR_URL: z.string(),
        TRUST_LEVEL_OUT_OF_BOUNDS: z.string(),
        IDENTITY_NOT_FOUND: z.string(),
        UNAUTHORIZED_IDENTITY_PROVIDER: z.string(),
      })
      .readonly(),

    /** @domain 4: JERARQUÍA DE AUTORIDAD (Public Roles) */
    authorityRoles: z
      .object({
        INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR: z.string(),
        PLATFORM_GLOBAL_MANAGER: z.string(),
        ORGANIZATION_ADMINISTRATOR: z.string(),
        ORGANIZATION_OPERATOR: z.string(),
        IDENTITY_REGISTERED: z.string(),
        IDENTITY_ANONYMOUS: z.string(),
      })
      .readonly(),
  })
  .readonly();

/** Tipo inferido del diccionario lingüístico de identidad. */
export type IIdentityLinguisticDictionary = z.infer<typeof IdentityLinguisticDictionarySchema>;
