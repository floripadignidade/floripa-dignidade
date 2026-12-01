/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/ValidateTerritorialReportADN.ts
 * @section Impact Analytics - Territorial Report Validator
 * @description Átomo encargado de validar la integridad estructural del reporte
 * geográfico de impacto contra `TerritorialImpactReportSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  type ITerritorialImpactReport,
  TerritorialImpactReportSchema,
} from '../../schemas/TerritorialImpactReport.schema';

/**
 * Valida un objeto de reporte territorial contra su contrato Zod inmutable.
 *
 * @param unvalidatedPayload - Datos del reporte generados por el orquestador.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para trazabilidad.
 * @returns {ITerritorialImpactReport} Reporte validado y sellado con `Object.freeze`.
 * @throws {ValidationException} Si el reporte viola el contrato de integridad.
 */
export const ValidateTerritorialReportADN = (
  unvalidatedPayload: unknown,
  correlationIdentifierFallback?: string,
): ITerritorialImpactReport => {
  const validationResult = TerritorialImpactReportSchema.safeParse(unvalidatedPayload);

  if (!validationResult.success) {
    const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
    const validationException = new ValidationException(
      'IMPACT_ANALYTICS_TERRITORIAL_REPORT_INVALID',
      Object.freeze({
        structuralIssuesCollection: validationResult.error.flatten(),
        apparatusIdentifierLiteral: 'TerritorialImpactReportSchema',
        correlationIdentifier,
      }),
    );

    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return Object.freeze(validationResult.data);
};
