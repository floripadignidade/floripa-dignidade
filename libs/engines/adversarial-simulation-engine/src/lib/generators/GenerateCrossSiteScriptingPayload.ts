/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/generators/GenerateCrossSiteScriptingPayload.ts
 * @section Adversarial Generators - Cross-Site Scripting (XSS)
 * @description Átomo puro encargado de generar vectores XSS para verificar esquemas
 * de contenido editorial, comentarios ciudadanos y saneamiento de URLs.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IAdversarialPayload } from './schemas/AdversarialPayload.schema';

/**
 * Genera vectores de prueba diseñados para detectar aceptación de marcado XSS o esquemas inseguros.
 *
 * @returns {IAdversarialPayload[]} Colección inmutable de vectores XSS estructurados.
 */
export const GenerateCrossSiteScriptingPayload = (): IAdversarialPayload[] => [
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: "<script>alert('XSS_BYPASS_TEST')</script>",
    attackTechniqueDescriptionLiteral:
      'Inyección de etiqueta script directa para verificar rechazo estructural en Zod.',
    intrinsicThreatSeverityLevel: 'HIGH_RISK',
  },
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: "<img src='x' onerror='alert(\"XSS\")'>",
    attackTechniqueDescriptionLiteral:
      'Evasión de limpieza básica de etiquetas script mediante atributos de evento HTML.',
    intrinsicThreatSeverityLevel: 'HIGH_RISK',
  },
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: 'javascript:eval(\'alert("XSS")\')',
    attackTechniqueDescriptionLiteral:
      'Abuso de protocolo URI javascript: en validadores permisivos de URL.',
    intrinsicThreatSeverityLevel: 'CRITICAL_COLLAPSE',
  },
  {
    payloadIdentifier: crypto.randomUUID(),
    maliciousPayloadContentSnapshot: "%3Cscript%3Ealert('XSS')%3C%2Fscript%3E",
    attackTechniqueDescriptionLiteral:
      'Evasión mediante codificación porcentual URL Encoding (Hexadecimal).',
    intrinsicThreatSeverityLevel: 'MODERATE_FLAW',
  },
];
