/**
 * @file libs/core/telemetry/src/lib/logic/drivers/internal/IdentifyComputationRuntime.ts
 * @section Telemetry Logic - Runtime Identity Atom
 * @description Átomo encargado de identificar el contexto de ejecución actual
 * (`SERVER` vs `CLIENT`) delegando en `DetermineServerRuntime()` para reconocer
 * tanto el hilo principal (`window`) como Web Workers (`WorkerGlobalScope`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DetermineServerRuntime } from '../../atomic/DetermineServerRuntime';

/**
 * Determina el literal del runtime actual de forma coherente con `DetermineServerRuntime`.
 *
 * @returns {'SERVER' | 'CLIENT'} Identificador técnico del entorno de ejecución.
 */
export const IdentifyComputationRuntime = (): 'SERVER' | 'CLIENT' =>
  DetermineServerRuntime() ? 'SERVER' : 'CLIENT';
