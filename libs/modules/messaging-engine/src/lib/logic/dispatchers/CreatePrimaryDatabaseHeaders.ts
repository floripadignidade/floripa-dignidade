/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/CreatePrimaryDatabaseHeaders.ts
 * @section Messaging Logic - Primary Database Headers Builder (Atom)
 * @description Átomo de lógica pura encargado de construir y sellar las cabeceras HTTP
 * para transacciones PostgREST con Supabase, inyectando autorización Bearer, `apikey` y
 * modo `Prefer` conforme a ISO/IEC 11179.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Modos de respuesta admitidos por la cabecera `Prefer` en PostgREST.
 */
export const ReturnPreferenceLiteralSchema = z
  .enum(['representation', 'minimal'])
  .default('minimal')
  .describe('Preferencia de retorno de datos tras mutaciones HTTP en PostgREST.');

/** Tipo literal de preferencia de retorno PostgREST. */
export type TReturnPreferenceLiteral = z.infer<typeof ReturnPreferenceLiteralSchema>;

/**
 * Contrato inmutable para cabeceras HTTP de transacciones PostgREST.
 */
export interface IPrimaryDatabaseHeadersResult {
  readonly 'Content-Type': string;
  readonly apikey: string;
  readonly Authorization: string;
  readonly Prefer: string;
}

/**
 * Construye el diccionario congelado de cabeceras HTTP para transacciones PostgREST.
 *
 * @param cloudSecurityKeySecret - Clave Service Role validada por `@floripa-dignidade/environment-validator`.
 * @param responsePreferenceLiteral - Modo de retorno (`minimal` o `representation`).
 * @returns {IPrimaryDatabaseHeadersResult} Cabeceras congeladas listas para `fetch`.
 */
export const CreatePrimaryDatabaseHeaders = (
  cloudSecurityKeySecret: string,
  responsePreferenceLiteral: TReturnPreferenceLiteral = 'minimal',
): IPrimaryDatabaseHeadersResult => {
  const sanitizedSecurityKeySecret = cloudSecurityKeySecret.trim();

  return Object.freeze({
    'Content-Type': 'application/json',
    apikey: sanitizedSecurityKeySecret,
    Authorization: `Bearer ${sanitizedSecurityKeySecret}`,
    Prefer: `return=${responsePreferenceLiteral}`,
  });
};
