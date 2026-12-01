/**
 * @file libs/core/telemetry/src/lib/logic/drivers/internal/PrimaryStorageConfiguration.ts
 * @section Telemetry Logic - Primary Storage Configuration
 * @description Única Fuente de Verdad (SSOT) para las constantes de persistencia
 * local de telemetría en navegador (clave, cuota máxima de 5 MiB y retención de poda).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const PRIMARY_STORAGE_CONFIGURATION = Object.freeze({
  /** Identificador de la clave de persistencia local en el navegador del ciudadano. */
  VAULT_KEY_LITERAL: 'FLORIPA_DIGNIDADE_TELEMETRY_VAULT',

  /** Límite de cuota física (5 MiB) para prevenir saturación del almacenamiento local. */
  MAXIMUM_BYTE_CAPACITY_QUANTITY: 5_242_880,

  /** Cantidad máxima de registros preservados ante recorte de emergencia por cuota de bytes. */
  PRUNING_RETENTION_QUANTITY: 100,
} as const);
