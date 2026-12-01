/**
 * @file apps/content-manager-system/src/app/(payload)/admin/importMap.ts
 * @section CMS Infrastructure - Import Map Generator
 * @description Centraliza el mapa de importaciones de componentes cliente para Payload CMS.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ImportMap } from 'payload';

/**
 * Mapa de dependencias cliente poblado por `payload generate:importmap`.
 */
export const importMap: ImportMap = {};
