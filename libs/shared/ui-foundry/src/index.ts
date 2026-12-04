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
 * Estatus: Incorporación de visualizaciones SVG accesibles WCAG 2.2 AAA (`AccessibleBarChart`,
 * `BudgetTrendLine`) y modal de acceso ciudadano conectado.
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
 * @description Ensambles intermedios para descubrimiento, visualización fiscal SVG y acceso seguro.
 */
export {
  AccessibleBarChart,
  type IAccessibleBarChartItem,
  type IAccessibleBarChartProperties,
} from './lib/molecules/AccessibleBarChart';
export {
  BudgetTrendLine,
  type IBudgetTrendLinePoint,
  type IBudgetTrendLineProperties,
} from './lib/molecules/BudgetTrendLine';
export { GlobalSearchWidget } from './lib/molecules/GlobalSearchWidget';
export { PortalAccessModalDialog } from './lib/molecules/PortalAccessModalDialog';

/**
 * @domain 3. ORGANISMOS DE INTERFAZ (Organisms)
 * @description Bloques compuestos de navegación institucional y captación ciudadana LGPD.
 */
export { GlobalMainNavigationHeader } from './lib/organisms/MainNavigationHeader';
export { NewsletterSubscriptionForm } from './lib/organisms/NewsletterSubscriptionForm';
