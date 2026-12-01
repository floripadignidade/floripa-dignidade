/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/BuildCloudPatchHeaders.ts
 * @section Newsletter Logic - Network Security Headers (Atom)
 * @description Átomo de lógica pura encargado de construir y congelar las cabeceras
 * HTTP para transacciones de actualización en Supabase PostgREST.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Contrato inmutable para las cabeceras HTTP de transacciones PostgREST.
 */
export interface IPrimaryCloudPatchHeaders {
  readonly 'Content-Type': string;
  readonly apikey: string;
  readonly Authorization: string;
  readonly Prefer: string;
}

/**
 * Genera el diccionario congelado de cabeceras HTTP para actualizaciones en Supabase.
 *
 * @param cloudSecurityKeySecret - Clave Service Role validada por `ValidateEnvironmentContract`.
 * @returns {IPrimaryCloudPatchHeaders} Cabeceras HTTP congeladas listas para `fetch`.
 */
export const BuildCloudPatchHeaders = (
  cloudSecurityKeySecret: string,
): IPrimaryCloudPatchHeaders => {
  const sanitizedKeySecret = cloudSecurityKeySecret.trim();

  return Object.freeze({
    'Content-Type': 'application/json',
    apikey: sanitizedKeySecret,
    Authorization: `Bearer ${sanitizedKeySecret}`,
    Prefer: 'return=representation',
  });
};
