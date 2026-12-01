/**
 * @file libs/core/routing/src/lib/logic/constants/RoutingSensorRegistry.ts
 * @section Routing Logic - Edge Sensor Pipeline Registry
 * @description Define el orden determinista de ejecución para los sensores perimetrales
 * en el Edge Runtime. El filtro anti-automatización precede a la redirección lingüística
 * para descartar tráfico automatizado sin cómputo innecesario.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Rendimiento y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ApplyLinguisticRedirection } from '../handlers/ApplyLinguisticRedirection';
import { FilterAutomatedInterference } from '../handlers/FilterAutomatedInterference';
import type { IMiddlewareHandler } from '../handlers/MiddlewareHandler.schema';

/**
 * Colección ordenada e inmutable de sensores perimetrales ejecutados en el Edge.
 */
export const EDGE_ROUTING_SENSORS_PIPELINE: readonly IMiddlewareHandler[] = Object.freeze([
  FilterAutomatedInterference,
  ApplyLinguisticRedirection,
] as const);
