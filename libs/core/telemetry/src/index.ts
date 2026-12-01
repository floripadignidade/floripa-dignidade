/**
 * @file libs/core/telemetry/src/index.ts
 * @section Core Infrastructure - Telemetry Package Entry Point (Barrel)
 * @description Orquestador central del sistema de observabilidad y trazabilidad del ecosistema.
 * Centraliza las capacidades de telemetría, integridad Merkle, procesamiento
 * en segundo plano, transporte cliente-gateway y resiliencia de persistencia local.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ClearPrimaryTelemetryVaultAction } from './lib/logic/drivers/ClearPrimaryTelemetryVaultAction';

/**
 * @version 1.6.2
 * Estatus: Exposición canónica de `ClearPrimaryTelemetryVaultAction` y transición
 * `@deprecated` de `ClearSovereignTelemetryVaultAction`.
 */
export const CORE_TELEMETRY_VERSION = '1.6.2';

/**
 * @domain 1. STRUCTURAL CONTRACTS (Schemas & Branded Types)
 * @description Contratos inmutables para la validación de señales y firmas digitales.
 */
export {
  ContentFingerprintSchema,
  CorrelationIdentifierSchema,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  SeverityLevelSchema,
  TelemetrySignalSchema,
} from './lib/schemas/TelemetrySignal.schema';

export type {
  ContentFingerprint,
  CorrelationIdentifier,
  ITelemetrySignal,
  ModuleIdentifier,
  OperationCode,
  SeverityLevel,
} from './lib/schemas/TelemetrySignal.schema';

/**
 * @domain 2. LINGUISTIC CONTRACTS (Internationalization)
 * @description Esquemas para la auditoría de diccionarios de logs semánticos.
 */
export { TelemetryLinguisticDictionarySchema } from './lib/i18n/TelemetryLinguisticDictionary.schema';

export type { ITelemetryLinguisticDictionary } from './lib/i18n/TelemetryLinguisticDictionary.schema';

/**
 * @domain 3. ATOMIC OBSERVABILITY (Pure Telemetry Atoms)
 * @description Funciones puras para el flujo telemétrico y observabilidad del ecosistema.
 */
export { EmitTelemetrySignal } from './lib/logic/atomic/EmitTelemetrySignal';
export { GenerateCorrelationIdentifier } from './lib/logic/atomic/GenerateCorrelationIdentifier';
export { ReportForensicException } from './lib/logic/atomic/ReportForensicException';
export { ResolveCorrelationIdentifier } from './lib/logic/atomic/ResolveCorrelationIdentifier';
export { TraceExecutionTime } from './lib/logic/atomic/TraceExecutionTime';

/**
 * @domain 4. INFRASTRUCTURE SENSORS (Isomorphic Detection)
 */
export { DetermineDevelopmentEnvironment } from './lib/logic/atomic/DetermineDevelopmentEnvironment';
export { DetermineServerRuntime } from './lib/logic/atomic/DetermineServerRuntime';

/**
 * @domain 5. TRANSPORT & RESILIENCE DRIVERS
 */

/* 5.1. Gestión de Memoria Volátil (Buffer Pipeline) */
export { AddTelemetrySignalToBuffer } from './lib/logic/drivers/AddTelemetrySignalToBuffer';
export { FlushTelemetryBufferSignals } from './lib/logic/drivers/FlushTelemetryBufferSignals';
export { GetTelemetryBufferSizeQuantity } from './lib/logic/drivers/GetTelemetryBufferSizeQuantity';

/* 5.2. Persistencia de Resiliencia Local */
export { ClearPrimaryTelemetryVaultAction };

/**
 * @deprecated Usar `ClearPrimaryTelemetryVaultAction`. Alias transicional pendiente de retiro
 * tras verificar cero consumidores externos en el monorepo.
 */
export const ClearSovereignTelemetryVaultAction = ClearPrimaryTelemetryVaultAction;

export { PersistTelemetrySignalsToLocalStorage } from './lib/logic/drivers/PersistTelemetrySignalsToLocalStorage';
export { RetrieveTelemetryBatchFromLocalStorage } from './lib/logic/drivers/RetrieveTelemetryBatchFromLocalStorage';

/* 5.3. Orquestación y Transporte Cloud / Cliente (I/O Delegation) */
export {
  QueueTelemetrySignalForTransportAction,
  ResetTelemetryTransportStateAction,
} from './lib/logic/drivers/LogTransportDriver';
export { RequestBackgroundComputation } from './lib/logic/drivers/RequestBackgroundComputation';
export { TransmitClientTelemetryBatch } from './lib/logic/drivers/TransmitClientTelemetryBatch';
export { TransmitTelemetrySignalsToCloud } from './lib/logic/drivers/TransmitTelemetrySignalsToCloud';
