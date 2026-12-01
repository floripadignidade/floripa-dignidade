/**
 * @file libs/core/environment-validator/src/lib/logic/atomic/ReportEnvironmentIntegrityViolation.ts
 * @section Environment Logic - Infrastructure Integrity Violation Reporter (Atom)
 * @description Átomo especializado de seguridad y manejo de excepciones encargado de procesar
 * los fallos de validación estructural en las variables de entorno.
 * Realiza el triaje de variables comprometidas, emite una señal telemétrica de severidad
 * CRITICAL conforme a ISO/IEC 11179 y ejecuta el bloqueo inmediato del sistema (Fail-Fast).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) e ISO/IEC 27001 (Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';
import { InternalSystemException } from '@floripa-dignidade/exceptions';
import type { ZodError } from 'zod';

/** Identificador técnico del aparato para el monitor de salud y telemetría forense. */
const ENVIRONMENT_VALIDATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'ENVIRONMENT_INFRASTRUCTURE_VALIDATOR',
);
const INTEGRITY_VIOLATION_OPERATION_CODE = OperationCodeSchema.parse(
  'ENVIRONMENT_INTEGRITY_VIOLATION',
);

/**
 * Procesa un error de validación de entorno, emite el reporte forense inmutable y aborta la ejecución.
 *
 * @param zodErrorReference - Instancia inmutable del error de esquema capturado en tiempo de validación.
 * @param correlationIdentifier - Identificador de correlación para trazabilidad cruzada de la transacción.
 * @throws {InternalSystemException} Bloqueo mandatorio de seguridad Fail-Fast.
 * @returns {never} Esta función interrumpe físicamente el flujo de ejecución mediante el lanzamiento de excepción.
 */
export const ReportEnvironmentIntegrityViolation = (
  zodErrorReference: ZodError,
  correlationIdentifier: string,
): never => {
  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifier);

  // 1. TRIAJE FORENSE DE VARIABLES COMPROMETIDAS (Cero exposición de valores secretos)
  const validationIssuesMetadata = zodErrorReference.flatten().fieldErrors;
  const compromisedVariablesCollection = Object.keys(validationIssuesMetadata);

  // 2. REPORTE DE SEÑAL CRÍTICA AL MONITOR DE SALUD SRE (Alineación con TelemetrySignalSchema)
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: ENVIRONMENT_VALIDATOR_IDENTIFIER,
    operationCodeLiteral: INTEGRITY_VIOLATION_OPERATION_CODE,
    correlationIdentifier: resolvedCorrelationIdentifier,
    messageContentLiteral: 'ENVIRONMENT.LOGS.INTEGRITY_VIOLATION',
    semanticIntentTag: 'INFRASTRUCTURE_VIOLATION_CRITICAL',
    contextMetadataSnapshot: Object.freeze({
      compromisedVariablesCollection,
      forensicDetailsSnapshot: validationIssuesMetadata,
    }),
  });

  // 3. BLOQUEO DE SEGURIDAD FAIL-FAST (Bypass Prevention)
  throw new InternalSystemException('FALLO_CRITICO_DE_ENTORNO_DETECTADO', {
    compromisedVariablesCollection,
    resolutionHintLiteral:
      'Sincronice los secretos requeridos en el proveedor Cloud (Supabase/Vercel/Google) antes de reiniciar.',
    correlationIdentifier: resolvedCorrelationIdentifier,
    forensicDetailsSnapshot: validationIssuesMetadata,
  });
};
