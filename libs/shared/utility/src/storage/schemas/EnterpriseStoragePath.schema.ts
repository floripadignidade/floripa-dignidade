/**
 * @file libs/shared/utility/src/storage/schemas/EnterpriseStoragePath.schema.ts
 * @section Storage Contracts - Enterprise Storage Path Schema
 * @description Contratos Zod inmutables y tipos nominales para validación de
 * parámetros de entrada y claves jerárquicas S3-Compatible libres de Path Traversal.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Seguridad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { EvidenceCategorySchema } from './MultimediaEvidence.schema';

/**
 * @name EnterpriseStoragePathLiteralSchema
 * @description Contrato Zod con sellado nominal para claves jerárquicas S3 válidas.
 */
export const EnterpriseStoragePathLiteralSchema = z
  .string()
  .trim()
  .min(1, { message: 'STORAGE_PATH_MUST_NOT_BE_EMPTY' })
  .refine(
    (pathCandidateLiteral: string): boolean =>
      !pathCandidateLiteral.includes('..') &&
      !pathCandidateLiteral.startsWith('/') &&
      !pathCandidateLiteral.endsWith('/') &&
      !pathCandidateLiteral.includes('//'),
    { message: 'INVALID_ENTERPRISE_STORAGE_PATH_STRUCTURE' },
  )
  .describe('Clave jerárquica relativa S3 saneada y libre de secuencias de salto de directorio.')
  .brand<'EnterpriseStoragePathLiteral'>();

export type TEnterpriseStoragePathLiteral = z.infer<typeof EnterpriseStoragePathLiteralSchema>;

/**
 * @name InstitutionalContextMetadataContractSchema
 * @description Contrato Zod inmutable para metadatos institucionales al construir claves S3.
 */
export const InstitutionalContextMetadataContractSchema = z
  .object({
    ownerOrganizationIdentifier: z
      .string()
      .default('GLOBAL_FLORIPA')
      .describe('Identificador de la organización responsable de la custodia.'),
    evidenceCategoryLiteral: EvidenceCategorySchema,
    originalFileNameLiteral: z
      .string()
      .trim()
      .min(1, { message: 'STORAGE.ERRORS.FILENAME_REQUIRED' })
      .describe('Nombre original del archivo para trazabilidad forense.'),
    mimeTypeLiteral: z
      .string()
      .regex(/^(image|application|video|audio)\//, {
        message: 'STORAGE.ERRORS.INVALID_MIME_TYPE',
      })
      .describe('Identificador técnico del formato MIME.'),
  })
  .readonly();

/**
 * @name GenerateEnterpriseStoragePathParametersSchema
 * @description Validador Zod inmutable para metadatos institucionales y UUID v4 único.
 */
export const GenerateEnterpriseStoragePathParametersSchema = z
  .object({
    institutionalContextMetadata: InstitutionalContextMetadataContractSchema,
    uniqueIdentifierLiteral: z
      .string()
      .trim()
      .uuid({ message: 'STORAGE_UNIQUE_IDENTIFIER_MUST_BE_UUID_V4' })
      .describe('Identificador único universal (UUID v4) para evitar colisiones de objetos S3.'),
  })
  .readonly();

export type IGenerateEnterpriseStoragePathParameters = z.infer<
  typeof GenerateEnterpriseStoragePathParametersSchema
>;
