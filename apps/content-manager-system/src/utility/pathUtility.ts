/**
 * @file apps/content-manager-system/src/utility/pathUtility.ts
 * @section CMS Infrastructure - Path Resolver
 * @description Proporciona capacidades de resolución de rutas absolutas para el
 * ecosistema de gestión de contenidos, garantizando interoperabilidad multiplataforma
 * (Windows/Linux) en la generación de tipos y artefactos de Payload CMS.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import path from 'node:path';

/**
 * Transforma una colección de segmentos en una ruta física absoluta
 * normalizada para el sistema operativo anfitrión.
 *
 * @param pathSegmentsCollection - Lista de directorios, subdirectorios o archivos.
 * @returns {string} Ruta absoluta normalizada.
 */
export const ResolveAbsolutePath = (...pathSegmentsCollection: string[]): string =>
  path.resolve(...pathSegmentsCollection);
