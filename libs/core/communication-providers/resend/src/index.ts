/**
 * @file libs/core/communication-providers/resend/src/index.ts
 * @section Resend Provider - Package Entry Point (Barrel)
 * @description Punto único de exportación pública para el adaptador transaccional Resend y su
 * sonda de disponibilidad SRE en el ecosistema Floripa Dignidade.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.1.0
 * Estatus: Exportaciones nominales explícitas y aislamiento bajo `OEDP-V18.1`.
 */
export const CORE_RESEND_PROVIDER_VERSION = '1.1.0';

/**
 * @domain 1. STRUCTURAL CONTRACTS (Schemas & Types)
 */
export {
  ResendConfigurationSchema,
  TransactionalEmailPayloadSchema,
} from './lib/schemas/ResendEmail.schema';

export type {
  IResendConfiguration,
  ITransactionalEmailPayload,
} from './lib/schemas/ResendEmail.schema';

/**
 * @domain 2. ATOMIC COMMUNICATION & HEALTH DRIVERS
 */
export { AuditResendHealthProbe } from './lib/logic/atomic/AuditResendHealthProbe';
export { SendTransactionalEmail } from './lib/logic/atomic/SendTransactionalEmail';
