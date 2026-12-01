/**
 * @file libs/modules/newsletter/src/index.ts
 * @section Newsletter Module - Master Entry Point (Barrel)
 * @description Único punto de exportación nominal autorizado para el módulo de
 * captación ciudadana y verificación Double Opt-In por correo electrónico.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión técnica sincronizada con `package.json`. */
export const MODULE_NEWSLETTER_VERSION = '1.2.0';

/**
 * @section 1. Contratos Estructurales Zod
 */
export {
  NewsletterSubscriptionSchema,
  type INewsletterSubscription,
} from './lib/schemas/NewsletterSubscription.schema';

export {
  NewsletterSubscriptionRequestSchema,
  SubscriptionVerificationChannelSchema,
  type INewsletterSubscriptionRequest,
  type ISubscriptionVerificationChannel,
} from './lib/schemas/NewsletterSubscriptionRequest.schema';

export {
  DispatchVerificationParametersSchema,
  type IDispatchVerificationParameters,
} from './lib/logic/atomic/schemas/DispatchNewsletterVerification.schema';

export {
  SavePendingSubscriptionParametersSchema,
  type ISavePendingSubscriptionParameters,
  type IValidatedPendingSubscriptionParameters,
} from './lib/logic/atomic/schemas/SavePendingSubscription.schema';

export type { IActivationResult } from './lib/logic/atomic/ActivateCloudSubscription';
export type { TPendingSubscriptionOutcome } from './lib/logic/atomic/ResolveExistingSubscriberConflict';

/**
 * @section 2. Contratos y Resolución Lingüística (i18n)
 */
export { NewsletterI18nSchema, type INewsletterI18n } from './lib/i18n/NewsletterI18n.schema';
export { LoadNewsletterLinguisticDictionary } from './lib/logic/atomic/LoadNewsletterLinguisticDictionary';

/**
 * @section 3. Orquestadores de Dominio Double Opt-In
 */
export { ProcessNewsletterSubscriptionRequest } from './lib/logic/atomic/ProcessNewsletterSubscriptionRequest';
export { ActivateCloudSubscription } from './lib/logic/atomic/ActivateCloudSubscription';

/**
 * @deprecated Utilizar `ActivateCloudSubscription` para ejecutar la transición transaccional en Supabase.
 */
export {
  ConfirmNewsletterSubscription,
  ConfirmNewsletterSubscriptionParametersSchema,
} from './lib/logic/atomic/ConfirmNewsletterSubscription';
