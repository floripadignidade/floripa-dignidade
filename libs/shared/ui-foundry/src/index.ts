/**
 * @file libs/shared/ui-foundry/src/index.ts
 * @section Shared UI Foundry - Package Entry Point (Master Barrel)
 * @description Punto único de entrada público para los componentes de interfaz React 19
 * y Next.js 16 del ecosistema Floripa Dignidade (`atoms`, `molecules`, `organisms`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Verbatim Module Syntax).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 40500 / W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.2.0
 * Estatus: Nivelación OEDP-V18.1 completada con memorización de validaciones Zod en
 * props, accesibilidad WAI-ARIA en cajón móvil, purga léxica y resolución Source-First.
 */
export const SHARED_UI_FOUNDRY_VERSION = '1.2.0';

/**
 * @domain 1. COMPONENTES ATÓMICOS (Atoms)
 * @description Unidades de interacción primaria e identidad institucional.
 */
export { GlobalActionButton } from './lib/atoms/GlobalActionButton';
export { GlobalBrandLogo } from './lib/atoms/GlobalBrandLogo';

/**
 * @domain 2. COMPONENTES MOLECULARES (Molecules)
 * @description Ensambles intermedios orientados a patrones de descubrimiento ciudadano.
 */
export { GlobalSearchWidget } from './lib/molecules/GlobalSearchWidget';

/**
 * @domain 3. ORGANISMOS DE INTERFAZ (Organisms)
 * @description Bloques compuestos de navegación institucional y captación ciudadana LGPD.
 */
export { GlobalMainNavigationHeader } from './lib/organisms/MainNavigationHeader';
export { NewsletterSubscriptionForm } from './lib/organisms/NewsletterSubscriptionForm';
