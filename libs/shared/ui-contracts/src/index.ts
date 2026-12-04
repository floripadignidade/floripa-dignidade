/**
 * @file index.ts
 * @section Shared UI Contracts - Package Entry Point (Master Barrel)
 * @description Única Fuente de Verdad (SSOT) para contratos de propiedades, accesibilidad
 * WAI-ARIA, composición visual y esquemas de internacionalización de componentes UI en el
 * ecosistema Floripa Dignidade.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Verbatim Module Syntax).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 40500 / W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.3.1
 * Estatus: Nivelación OEDP-V18.1 completada con resolución Source-First, contratos `.readonly()`
 * y compatibilidad con React 19 y resolución `bundler`.
 */
export const SHARED_UI_CONTRACTS_VERSION = '1.3.1';

/**
 * @domain 1. ACCESIBILIDAD UNIVERSAL (WAI-ARIA)
 */
export { AriaAttributesSchema } from './lib/accessibility/AriaContract.schema';
export type { IAriaAttributes } from './lib/accessibility/AriaContract.schema';

/**
 * @domain 2. PRIMITIVOS ATÓMICOS (Base UI Contracts)
 */
export { UiPrimitivesBaseSchema, UiPrimitivesSchema } from './lib/primitives/UiPrimitives.schema';
export type { IUiPrimitives } from './lib/primitives/UiPrimitives.schema';

/**
 * @domain 3. IDENTIDAD INSTITUCIONAL (Branding Contracts)
 */
export { GlobalBrandLogoPropertiesSchema } from './lib/primitives/GlobalBrandLogo.schema';
export type { IGlobalBrandLogoProperties } from './lib/primitives/GlobalBrandLogo.schema';

/**
 * @domain 4. MOTORES DE DESCUBRIMIENTO (Search Contracts)
 */
export { GlobalSearchWidgetPropertiesSchema } from './lib/primitives/GlobalSearchWidget.schema';
export type {
  IGlobalSearchWidgetProperties,
  IGlobalSearchWidgetPropertiesInput,
} from './lib/primitives/GlobalSearchWidget.schema';

/**
 * @domain 5. CAPTACIÓN CIUDADANA Y ACCESO (Newsletter & Auth Contracts)
 */
export {
  NewsletterSubscriptionFormPropertiesSchema,
  NewsletterSubscriptionFormSchema,
} from './lib/primitives/NewsletterForm.schema';
export type {
  INewsletterSubscriptionForm,
  INewsletterSubscriptionFormProperties,
} from './lib/primitives/NewsletterForm.schema';

export { NewsletterSubscriptionFormI18nSchema } from './lib/composition/NewsletterFormI18n.schema';
export type { INewsletterSubscriptionFormI18n } from './lib/composition/NewsletterFormI18n.schema';

export {
  PortalAccessModalI18nSchema,
  PortalAccessModalPropertiesSchema,
} from './lib/primitives/PortalAccessModal.schema';
export type {
  IPortalAccessModalI18n,
  IPortalAccessModalProperties,
} from './lib/primitives/PortalAccessModal.schema';

/**
 * @domain 6. ORQUESTACIÓN DE COMPOSICIÓN (Layout & Organisms)
 */
export {
  CompositeUiSchema,
  InteractionStateSchema,
  ResponsiveVisibilitySchema,
  VisualLayoutVariantSchema,
} from './lib/composition/CompositeUi.schema';
export type { ICompositeUi } from './lib/composition/CompositeUi.schema';

export {
  MainNavigationHeaderI18nSchema,
  MainNavigationHeaderPropertiesSchema,
} from './lib/composition/MainNavigationHeader.schema';
export type {
  IMainNavigationHeaderI18n,
  IMainNavigationHeaderProperties,
} from './lib/composition/MainNavigationHeader.schema';
