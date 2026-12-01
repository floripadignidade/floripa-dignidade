/**
 * @file libs/engines/health-monitor/src/lib/logic/MonitorInfrastructureService.ts
 * @section Health Monitoring - Infrastructure Probe Orchestrator
 * @description Orquestador encargado de la vigilancia lógica de servicios externos e
 * internos. Valida entradas y opciones contra contratos Zod (con alerta SRE ante fallback),
 * ejecuta la sonda con timeout y `AbortSignal`, clasifica el estado ontológico (`UP`,
 * `DEGRADED`, `DOWN`) y emite una señal telemétrica consolidada conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  type IInfrastructureCheck,
  InfrastructureCheckSchema,
} from '../schemas/HealthStatus.schema';
import { ClassifyInfrastructureHealth } from './atomic/ClassifyInfrastructureHealth';
import { EmitHealthProbeOutcomeTelemetry } from './atomic/EmitHealthProbeOutcomeTelemetry';
import { ExecuteProbeWithTimeoutGuard } from './atomic/ExecuteProbeWithTimeoutGuard';
import { ResolveHealthMonitorDictionary } from './atomic/ResolveHealthMonitorDictionary';
import {
  type IMonitorInfrastructureServiceOptions,
  type IMonitorInfrastructureServiceOptionsInput,
  MonitorInfrastructureServiceOptionsSchema,
  ServiceNameIdentifierSchema,
  type THealthProbeAction,
} from './atomic/schemas/MonitorInfrastructureService.schema';

const MONITOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'INFRASTRUCTURE_HEALTH_MONITOR',
);
const OPTIONS_FALLBACK_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'HEALTH_MONITOR_OPTIONS_FALLBACK',
);

const resolveValidatedOptionsAction = (
  rawOptionsSnapshot: IMonitorInfrastructureServiceOptionsInput,
): {
  readonly validatedOptions: IMonitorInfrastructureServiceOptions;
  readonly correlationIdentifier: CorrelationIdentifier;
} => {
  const optionsValidationResult =
    MonitorInfrastructureServiceOptionsSchema.safeParse(rawOptionsSnapshot);

  if (optionsValidationResult.success) {
    return Object.freeze({
      validatedOptions: optionsValidationResult.data,
      correlationIdentifier: ResolveCorrelationIdentifier(
        optionsValidationResult.data.correlationIdentifier,
      ),
    });
  }

  const correlationIdentifier = ResolveCorrelationIdentifier(
    rawOptionsSnapshot.correlationIdentifier,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: MONITOR_MODULE_IDENTIFIER,
    operationCodeLiteral: OPTIONS_FALLBACK_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Opciones inválidas en MonitorInfrastructureService; aplicando valores por defecto.',
    semanticIntentTag: 'HEALTH_MONITOR_OPTIONS_VALIDATION_WARNING',
    contextMetadataSnapshot: Object.freeze({
      validationIssuesCollection: optionsValidationResult.error.flatten(),
    }),
  });

  return Object.freeze({
    validatedOptions: MonitorInfrastructureServiceOptionsSchema.parse({}),
    correlationIdentifier,
  });
};

/**
 * Ejecuta una sonda de salud integral sobre un servicio del ecosistema con timeout SRE,
 * cancelación opcional por `AbortSignal` y auditoría Zod.
 *
 * @param targetServiceNameLiteral - Nombre técnico del servicio (ejemplo: `SUPABASE_REST_API`).
 * @param executeHealthCheckAction - Acción asíncrona (con `AbortSignal` opcional) que verifica el servicio.
 * @param rawOptionsSnapshot - Opciones opcionales de timeout, umbral de latencia, idioma y correlación.
 * @returns {Promise<IInfrastructureCheck>} Reporte de salud inmutable y validado contra `InfrastructureCheckSchema`.
 * @throws {ValidationException} Si el nombre del servicio o el callback de sonda incumplen el contrato.
 */
export const MonitorInfrastructureService = async (
  targetServiceNameLiteral: string,
  executeHealthCheckAction: THealthProbeAction,
  rawOptionsSnapshot: IMonitorInfrastructureServiceOptionsInput = {},
): Promise<IInfrastructureCheck> => {
  const { validatedOptions, correlationIdentifier } =
    resolveValidatedOptionsAction(rawOptionsSnapshot);

  const serviceNameValidationResult =
    ServiceNameIdentifierSchema.safeParse(targetServiceNameLiteral);
  const isProbeFunctionValidBoolean = typeof executeHealthCheckAction === 'function';

  if (!serviceNameValidationResult.success || !isProbeFunctionValidBoolean) {
    const validationException = new ValidationException(
      'INFRASTRUCTURE_HEALTH_PROBE_INPUT_INVALID',
      {
        hasValidServiceNameBoolean: serviceNameValidationResult.success,
        isProbeFunctionValidBoolean,
        correlationIdentifier,
      },
    );

    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  const validatedServiceNameLiteral = serviceNameValidationResult.data;
  const dictionarySnapshot = ResolveHealthMonitorDictionary(validatedOptions.localeIdentifier);

  const probeExecutionResult = await ExecuteProbeWithTimeoutGuard(
    executeHealthCheckAction,
    validatedOptions.timeoutInMillisecondsQuantity,
    dictionarySnapshot.telemetry.probeTimeoutLiteral,
  );

  const infrastructureHealthStatus = ClassifyInfrastructureHealth(
    probeExecutionResult.isServiceAvailableBoolean,
    probeExecutionResult.executionLatencyInMillisecondsQuantity,
    validatedOptions.degradedLatencyThresholdInMillisecondsQuantity,
  );

  const validatedHealthReportSnapshot = InfrastructureCheckSchema.parse({
    serviceName: validatedServiceNameLiteral,
    status: infrastructureHealthStatus,
    latencyInMilliseconds: probeExecutionResult.executionLatencyInMillisecondsQuantity,
    lastCheckTimestamp: new Date().toISOString(),
  });

  EmitHealthProbeOutcomeTelemetry({
    moduleIdentifierLiteral: MONITOR_MODULE_IDENTIFIER,
    targetServiceNameLiteral: validatedServiceNameLiteral,
    infrastructureHealthStatus,
    executionLatencyInMillisecondsQuantity:
      probeExecutionResult.executionLatencyInMillisecondsQuantity,
    correlationIdentifier,
    dictionarySnapshot,
    failureDiagnosticLiteral: probeExecutionResult.failureDiagnosticLiteral,
    httpStatusCodeNumeric: probeExecutionResult.httpStatusCodeNumeric,
  });

  return Object.freeze(validatedHealthReportSnapshot);
};
