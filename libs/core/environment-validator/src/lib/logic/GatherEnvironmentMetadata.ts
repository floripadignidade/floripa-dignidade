/**
 * @file libs/core/environment-validator/src/lib/logic/GatherEnvironmentMetadata.ts
 * @section Environment Logic - Hardware Metadata Sensor (Atom)
 * @description Átomo de lógica pura encargado de la extracción física y segura de las
 * variables de entorno del proceso de ejecución. Actúa como sensor primario de entorno,
 * aislando el acceso a `process.env` para garantizar interoperabilidad isomórfica entre
 * Node.js, Vercel Serverless, contenedores y Edge Runtimes.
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

/** Identificador técnico del aparato para el monitor de salud y telemetría forense. */
const SENSOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('ENVIRONMENT_HARDWARE_SENSOR');
const HARDWARE_METADATA_EXTRACTED_CODE = OperationCodeSchema.parse('HARDWARE_METADATA_EXTRACTED');

/**
 * @interface IGlobalExecutionContext
 * @description Puente de tipos institucional para el acceso seguro al objeto de proceso
 * del sistema operativo o entorno de ejecución en la nube.
 */
interface IGlobalExecutionContext {
  readonly process?: {
    readonly env: Record<string, string | undefined>;
  };
}

/**
 * @name IEnvironmentMetadataSnapshot
 * @description Representación física inmutable de la colección de metadatos capturados.
 */
export type IEnvironmentMetadataSnapshot = Readonly<Record<string, string | undefined>>;

/**
 * Recolecta las variables de entorno inyectadas en el proceso o contenedor de ejecución.
 * Implementa una estrategia de captura pasiva, unifica correlación SRE y sella el resultado.
 *
 * @param correlationIdentifier - Identificador UUID v4 opcional heredado de la transacción padre.
 * @returns {IEnvironmentMetadataSnapshot} Colección inmutable y sellada de metadatos de entorno.
 */
export const GatherEnvironmentMetadata = (
  correlationIdentifier?: string,
): IEnvironmentMetadataSnapshot => {
  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifier);

  const globalExecutionContextReference = globalThis as unknown as IGlobalExecutionContext;

  const rawEnvironmentVariablesRecord =
    typeof process !== 'undefined' && process.env
      ? process.env
      : (globalExecutionContextReference.process?.env ?? {});

  const environmentVariablesCountQuantity = Object.keys(rawEnvironmentVariablesRecord).length;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'DEBUG',
    moduleIdentifierLiteral: SENSOR_MODULE_IDENTIFIER,
    operationCodeLiteral: HARDWARE_METADATA_EXTRACTED_CODE,
    correlationIdentifier: resolvedCorrelationIdentifier,
    messageContentLiteral:
      'Sensor de entorno activado: Captura de variables de entorno finalizada.',
    semanticIntentTag: 'HARDWARE_ENVIRONMENT_ACQUISITION',
    contextMetadataSnapshot: Object.freeze({
      variablesCountQuantity: environmentVariablesCountQuantity,
    }),
  });

  return Object.freeze({ ...rawEnvironmentVariablesRecord });
};
