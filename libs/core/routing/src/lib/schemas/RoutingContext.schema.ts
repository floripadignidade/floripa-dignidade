/**
 * @file libs/core/routing/src/lib/schemas/RoutingContext.schema.ts
 * @section Routing Contracts - Request Context Schema
 * @description Define la estructura inmutable de los metadatos de contexto por cada solicitud
 * interceptada en el perímetro Edge.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0030.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { SupportedLocaleSchema } from './RoutingConfiguration.schema';

/**
 * Contrato estructural inmutable para el contexto de enrutamiento perimetral.
 */
export const RoutingContextSchema = z
  .object({
    correlationIdentifier: z
      .string()
      .uuid()
      .describe('Identificador único UUID v4 de la transacción para rastreo forense.'),

    detectedLocale: SupportedLocaleSchema.describe(
      'Código BCP 47 activo detectado o resuelto por respaldo institucional.',
    ),

    clientMetadata: z
      .object({
        ipAddressLiteral: z.string().default('unknown'),
        userAgentLiteral: z.string().default('unknown'),
        deviceFingerprintLiteral: z.string().optional(),
      })
      .readonly()
      .describe('Metadatos técnicos del cliente para auditoría de seguridad perimetral.'),

    isRequestAuthorizedBoolean: z
      .boolean()
      .default(true)
      .describe('Indicador de autorización de flujo dentro del pipeline Edge.'),

    targetRedirectUrlLiteral: z
      .string()
      .optional()
      .describe('URL de destino calculada cuando aplica redirección perimetral.'),
  })
  .describe('Contexto inmutable de ejecución por solicitud en el Edge Runtime.')
  .readonly();

export type IRoutingContext = z.infer<typeof RoutingContextSchema>;
