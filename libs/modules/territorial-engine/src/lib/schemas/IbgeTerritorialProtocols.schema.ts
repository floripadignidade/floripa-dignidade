/**
 * @file libs/modules/territorial-engine/src/lib/schemas/IbgeTerritorialProtocols.schema.ts
 * @section Territorial Contracts - IBGE External API Protocols
 * @description Define el contrato estructural inmutable para validar los datos abiertos
 * provenientes de la API de Localidades del IBGE antes de su normalización interna.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Representación inmutable de un distrito según la API de Localidades del IBGE.
 */
export const IbgeDistrictRawResponseSchema = z
  .object({
    id: z.number().int().positive().describe('Código numérico oficial del distrito en el IBGE.'),
    nome: z.string().trim().min(1).describe('Nombre oficial de la localidad en el IBGE.'),
    municipio: z
      .object({
        id: z.number().int().positive().describe('Código numérico oficial del municipio.'),
        nome: z.string().trim().min(1).describe('Nombre oficial del municipio.'),
        UF: z
          .object({
            id: z.number().int().positive().describe('Código numérico de la unidad federativa.'),
            sigla: z.string().trim().min(2).describe('Sigla oficial de la unidad federativa.'),
            nome: z.string().trim().min(1).describe('Nombre oficial de la unidad federativa.'),
          })
          .readonly()
          .describe('Unidad federativa asociada al municipio.'),
      })
      .readonly()
      .describe('Metadatos del municipio contenedor del distrito.'),
  })
  .readonly()
  .describe('Contrato de respuesta individual de distrito del IBGE.');

/**
 * Colección inmutable de distritos devuelta por la API del IBGE.
 */
export const IbgeDistrictCollectionSchema = z
  .array(IbgeDistrictRawResponseSchema)
  .readonly()
  .describe('Colección inmutable de distritos devueltos por la API de Localidades del IBGE.');

export type IIbgeDistrictRawResponse = z.infer<typeof IbgeDistrictRawResponseSchema>;
export type IIbgeDistrictCollection = z.infer<typeof IbgeDistrictCollectionSchema>;
