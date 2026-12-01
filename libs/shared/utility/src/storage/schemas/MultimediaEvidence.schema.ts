/**
 * @file libs/shared/utility/src/storage/schemas/MultimediaEvidence.schema.ts
 * @section Storage Contracts - Multimedia Evidence Schema
 * @description Contrato Zod inmutable para activos físicos (denuncias, facturas, actas).
 * Valida tipos binarios web/Edge sin depender de `Buffer` de Node.js, categoría
 * institucional y límite de cuota de `15 MiB`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic Integrity).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/** Límite máximo institucional de tamaño de archivo permitido (15 MiB). */
export const MAXIMUM_MULTIMEDIA_FILE_SIZE_BYTES_QUANTITY = 15_728_640;

/**
 * @name EvidenceIdentifierSchema
 * @description Sello nominal UUID v4 para identificadores únicos de evidencia.
 */
export const EvidenceIdentifierSchema = z.string().uuid().brand<'EvidenceIdentifier'>();
export type TEvidenceIdentifier = z.infer<typeof EvidenceIdentifierSchema>;

/**
 * @name EvidenceCategorySchema
 * @description Clasificación funcional de la evidencia multimedia o documental.
 */
export const EvidenceCategorySchema = z
  .enum(['HUMAN_RIGHTS_PROOF', 'FINANCIAL_INVOICE', 'INSTITUTIONAL_ASSET', 'CITIZEN_REPORT'])
  .describe('Categoría técnica que determina la política de retención y acceso.');

export type TEvidenceCategory = z.infer<typeof EvidenceCategorySchema>;

/**
 * @name MultimediaEvidencePayloadSchema
 * @description Validador Zod inmutable para la carga útil binaria y metadatos institucionales.
 */
export const MultimediaEvidencePayloadSchema = z
  .object({
    fileBlobReference: z
      .instanceof(Blob)
      .or(z.instanceof(Uint8Array))
      .or(z.instanceof(ArrayBuffer))
      .describe('Cuerpo binario isomórfico del archivo (`Blob`, `Uint8Array` o `ArrayBuffer`).'),

    institutionalContextMetadata: z
      .object({
        ownerOrganizationIdentifier: z
          .string()
          .trim()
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
      .readonly(),

    fileSizeInBytesQuantity: z
      .number()
      .nonnegative()
      .max(MAXIMUM_MULTIMEDIA_FILE_SIZE_BYTES_QUANTITY, {
        message: 'STORAGE.ERRORS.FILE_TOO_LARGE_MAX_15MB',
      })
      .describe('Tamaño físico del archivo en bytes acotado al límite de 15 MiB.'),
  })
  .readonly();

export type IMultimediaEvidencePayload = z.infer<typeof MultimediaEvidencePayloadSchema>;
