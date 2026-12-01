/**
 * @file libs/shared/utility/src/styles/GlobalStyleClassMerger.ts
 * @section Shared Utility - Tailwind Style Class Merger
 * @description Utilidad pura para componer y resolver colisiones de especificidad
 * entre clases Tailwind CSS, encapsulando `clsx` y `tailwind-merge` bajo firma
 * tipada explícita.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Verbatim Module Syntax).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Fusiona entradas condicionales de clases CSS resolviendo conflictos de Tailwind.
 *
 * @param styleClassInputs - Colección de clases condicionales (`string`, arreglos, objetos).
 * @returns {string} Cadena final de clases CSS purificada y sin conflictos.
 */
export const GlobalStyleClassMerger = (...styleClassInputs: ClassValue[]): string => {
  const composedClassesLiteral = clsx(styleClassInputs);
  return twMerge(composedClassesLiteral);
};
