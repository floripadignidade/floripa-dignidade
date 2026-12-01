/**
 * @file libs/core/telemetry/src/lib/logic/atomic/DetermineDevelopmentEnvironment.ts
 * @section Telemetry Logic - Mode Discovery Atom
 * @description Átomo isomórfico encargado de determinar si el runtime actual opera en modo
 * de desarrollo local. Prioriza `NODE_ENV` explícito en entornos Node/Edge/Jest y, en
 * navegadores sin objeto `process`, evalúa el hostname activo bajo política Fail-Closed
 * para evitar falsos positivos en producción y preview.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DetermineServerRuntime } from './DetermineServerRuntime';

const LOCAL_DEVELOPMENT_HOSTNAMES_SET: ReadonlySet<string> = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
  '0.0.0.0',
]);

/**
 * @interface IGlobalRuntimeEnvironmentContext
 * @description Puente estructural isomórfico para leer metadatos de entorno sin acoplar tipos DOM/Node.
 */
interface IGlobalRuntimeEnvironmentContext {
  readonly process?: {
    readonly env?: Readonly<Record<string, string | undefined>>;
  };
  readonly location?: {
    readonly hostname?: string;
  };
}

/**
 * Evalúa si el hostname del navegador corresponde a un entorno local de desarrollo.
 *
 * @param globalContextReference - Referencia tipada a `globalThis`.
 * @returns {boolean} Verdadero únicamente para hosts locales explícitos o dominios `.local`.
 */
const resolveBrowserLocalhostStatus = (
  globalContextReference: IGlobalRuntimeEnvironmentContext,
): boolean => {
  const activeHostnameLiteral =
    globalContextReference.location?.hostname?.trim().toLowerCase() ?? '';

  if (activeHostnameLiteral.length === 0) {
    return false;
  }

  return (
    LOCAL_DEVELOPMENT_HOSTNAMES_SET.has(activeHostnameLiteral) ||
    activeHostnameLiteral.endsWith('.local')
  );
};

/**
 * Determina de forma determinista e isomórfica si el entorno activo es desarrollo local.
 *
 * @returns {boolean} Verdadero si el proceso corre con `NODE_ENV === 'development'` o en navegador local.
 */
export const DetermineDevelopmentEnvironment = (): boolean => {
  const globalContextReference = globalThis as unknown as IGlobalRuntimeEnvironmentContext;
  const explicitNodeEnvironmentLiteral = globalContextReference.process?.env?.['NODE_ENV']
    ?.trim()
    .toLowerCase();

  if (explicitNodeEnvironmentLiteral !== undefined && explicitNodeEnvironmentLiteral.length > 0) {
    return explicitNodeEnvironmentLiteral === 'development';
  }

  if (DetermineServerRuntime()) {
    return false;
  }

  return resolveBrowserLocalhostStatus(globalContextReference);
};
