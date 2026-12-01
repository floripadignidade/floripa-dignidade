/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/i18n/AdversarialSimulationI18n.schema.ts
 * @section Adversarial Engine Contracts - Linguistic Integrity Schema
 * @description Define el contrato inmutable para los diccionarios localizados del
 * motor de simulación adversaria (`pt-BR`, `es-ES`, `en-US`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name AdversarialSimulationI18nSchema
 * @description Validador Zod inmutable para los diccionarios localizados de simulación adversaria.
 */
export const AdversarialSimulationI18nSchema = z
  .object({
    logs: z
      .object({
        SIMULATION_STARTED: z.string().min(1).describe('Mensaje de inicio de simulación.'),
        SIMULATION_COMPLETED: z.string().min(1).describe('Mensaje de finalización nominal.'),
        BREACH_DETECTED: z.string().min(1).describe('Alerta crítica de vulnerabilidad confirmada.'),
        DEFENSES_HELD: z.string().min(1).describe('Confirmación de integridad ante vectores.'),
      })
      .readonly(),

    threatLevels: z
      .object({
        CRITICAL_COLLAPSE: z
          .string()
          .min(1)
          .describe('Definición de riesgo máximo (ejecución o fuga masiva de PII).'),
        HIGH_RISK: z
          .string()
          .min(1)
          .describe('Definición de riesgo alto (bypass de validación o autorización).'),
        MODERATE_FLAW: z.string().min(1).describe('Definición de debilidad estructural moderada.'),
        LOW_FRICTION: z.string().min(1).describe('Definición de hallazgo menor.'),
      })
      .readonly(),

    audit: z
      .object({
        reportHeadlineLiteral: z.string().min(1).describe('Título del reporte de auditoría.'),
        remediationPreambleLiteral: z
          .string()
          .min(1)
          .describe('Texto introductorio para recomendaciones de mitigación.'),
        noVulnerabilitiesFoundLiteral: z
          .string()
          .min(1)
          .describe('Mensaje emitido cuando no se detectan brechas en los esquemas.'),
      })
      .readonly(),
  })
  .readonly();

export type IAdversarialSimulationI18n = z.infer<typeof AdversarialSimulationI18nSchema>;
