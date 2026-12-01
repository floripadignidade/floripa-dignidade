/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/generators/atomic/LoadAdversarialArsenal.ts
 * @section Adversarial Generators - Arsenal Loader Atom
 * @description Átomo encargado de consolidar el catálogo completo de vectores
 * adversarios disponibles para evaluación en memoria.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GenerateCrossSiteScriptingPayload } from '../GenerateCrossSiteScriptingPayload';
import { GenerateSqlInjectionPayload } from '../GenerateSqlInjectionPayload';
import type { IAdversarialPayload } from '../schemas/AdversarialPayload.schema';

/**
 * Carga y combina todos los vectores de prueba adversaria (SQLi y XSS).
 *
 * @returns {IAdversarialPayload[]} Colección completa e inmutable de vectores de prueba.
 */
export const LoadAdversarialArsenal = (): IAdversarialPayload[] => [
  ...GenerateSqlInjectionPayload(),
  ...GenerateCrossSiteScriptingPayload(),
];
