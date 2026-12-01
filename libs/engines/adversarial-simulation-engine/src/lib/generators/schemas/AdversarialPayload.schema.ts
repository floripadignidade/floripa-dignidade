/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/generators/schemas/AdversarialPayload.schema.ts
 * @section Adversarial Contracts - Payload Vector Schema
 * @description Define el contrato estructural inmutable de un vector de prueba
 * adversaria para garantizar trazabilidad e informes explicativos reproducibles.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { ThreatSeverityLevelSchema } from '../../schemas/AdversarialVulnerability.schema';

/**
 * @name AdversarialPayloadSchema
 * @description Estructura inmutable de un vector de inyección simulado.
 */
export const AdversarialPayloadSchema = z
  .object({
    payloadIdentifier: z.string().uuid(),

    maliciousPayloadContentSnapshot: z
      .unknown()
      .describe('Contenido de prueba enviado hacia el esquema Zod bajo evaluación.'),

    attackTechniqueDescriptionLiteral: z
      .string()
      .describe('Explicación técnica del vector (por ejemplo, inyección SQL o XSS).'),

    intrinsicThreatSeverityLevel: ThreatSeverityLevelSchema,
  })
  .readonly();

export type IAdversarialPayload = z.infer<typeof AdversarialPayloadSchema>;
