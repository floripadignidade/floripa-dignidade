/**
 * @file libs/shared/utility/src/headers/GlobalSecurityHeaders.ts
 * @section Shared Utility - Global Security Headers Wrapper
 * @description Envoltorio tipado e inmutable para la colección institucional de cabeceras
 * de endurecimiento HTTP, respaldada en JSON para consumo directo desde `next.config.js`
 * y utilidades Node.js sin paso previo de compilación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import SecurityHeadersSiloSnapshot from './GlobalSecurityHeaders.json';

/**
 * @interface ISecurityHeader
 * @description Representación tipada de una tupla de cabecera de seguridad HTTP.
 */
export interface ISecurityHeader {
  /** Nombre normalizado de la cabecera (ej: `X-Frame-Options`). */
  readonly key: string;
  /** Valor de la directiva de seguridad (ej: `DENY`). */
  readonly value: string;
}

/**
 * @name GLOBAL_SECURITY_HEADERS_COLLECTION
 * @description Colección inmutable de cabeceras HTTP de seguridad del ecosistema.
 */
export const GLOBAL_SECURITY_HEADERS_COLLECTION: readonly ISecurityHeader[] = Object.freeze(
  (SecurityHeadersSiloSnapshot as readonly ISecurityHeader[]).map((headerEntrySnapshot) =>
    Object.freeze({ ...headerEntrySnapshot }),
  ),
);
