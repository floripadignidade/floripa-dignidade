/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/generators/GenerateSqlInjectionPayload.ts
 * @section Adversarial Generators - SQL Injection (SQLi)
 * @description Átomo de lógica pura que genera vectores de inyección SQL y polución
 * JSONB orientados a verificar validadores de frontera antes de PostgREST/PostgreSQL.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IAdversarialPayload } from './schemas/AdversarialPayload.schema';

/**
 * Genera una colección determinista de vectores de prueba SQLi y polución JSONB.
 *
 * @returns {IAdversarialPayload[]} Colección de vectores de inyección estructurados.
 */
export const GenerateSqlInjectionPayload = (): IAdversarialPayload[] => [
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: "' OR 1=1 --",
    attackTechniqueDescriptionLiteral:
      'Tautología clásica para validar rechazo de operadores SQL en cadenas de entrada.',
    intrinsicThreatSeverityLevel: 'CRITICAL_COLLAPSE',
  },
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: "admin' /*",
    attackTechniqueDescriptionLiteral: 'Evasión de filtros mediante comentarios SQL en línea.',
    intrinsicThreatSeverityLevel: 'HIGH_RISK',
  },
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: "'; EXEC pg_sleep(5); --",
    attackTechniqueDescriptionLiteral: 'Inyección SQL basada en retardo temporal (Blind SQLi).',
    intrinsicThreatSeverityLevel: 'CRITICAL_COLLAPSE',
  },
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: '{"role": "admin", "id": "1"}',
    attackTechniqueDescriptionLiteral: 'Intento de polución de parámetros JSONB en endpoints REST.',
    intrinsicThreatSeverityLevel: 'HIGH_RISK',
  },
];
