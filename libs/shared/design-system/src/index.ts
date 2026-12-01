/**
 * @file libs/shared/design-system/src/index.ts
 * @section Shared Design System - Package Master Entry Point (SSOT)
 * @description Única Fuente de Verdad (SSOT) para la identidad visual institucional
 * del ecosistema Floripa Dignidade. Centraliza la exportación nominal de tokens cromáticos,
 * tipográficos, medidas de espaciado y la instancia maestra del tema global validada
 * y sellada inmutablemente contra `DesignSystemSchema` (ADR 0029).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DesignSystemSchema, type IDesignSystem } from './lib/schemas/DesignSystem.schema';
import { GLOBAL_COLOR_DEFINITION } from './lib/tokens/ColorPalette.tokens';

/**
 * Versión técnica del paquete de diseño institucional sincronizada con `package.json`.
 */
export const SHARED_DESIGN_SYSTEM_VERSION = '1.3.1';

const freezeDesignSystemSnapshotAction = (themeSnapshot: IDesignSystem): IDesignSystem =>
  Object.freeze({
    ...themeSnapshot,
    tokens: Object.freeze({
      colorPalette: Object.freeze(themeSnapshot.tokens.colorPalette),
      spacingSystem: Object.freeze(themeSnapshot.tokens.spacingSystem),
      typographyHierarchy: Object.freeze(themeSnapshot.tokens.typographyHierarchy),
    }),
    accessibilityStandard: Object.freeze(themeSnapshot.accessibilityStandard),
  });

/**
 * Instancia inmutable y certificada de la identidad visual institucional.
 * Actúa como referencia maestra para `@floripa-dignidade/shared-ui-foundry` y las
 * aplicaciones del ecosistema (`apps/floripa-dignidade`, `apps/content-manager-system`).
 *
 * @throws {ZodError} Si la configuración viola las restricciones estructurales de Zod.
 */
export const GlobalThemeConfiguration: IDesignSystem = freezeDesignSystemSnapshotAction(
  DesignSystemSchema.parse({
    schemaVersion: SHARED_DESIGN_SYSTEM_VERSION,
    themeMode: 'SYSTEM',
    tokens: {
      colorPalette: {
        brandPrimary: GLOBAL_COLOR_DEFINITION.navyDeepBlue,
        brandSecondary: GLOBAL_COLOR_DEFINITION.bridgeLightBlue,
        actionCall: GLOBAL_COLOR_DEFINITION.actionAmberOrange,
        actionHover: GLOBAL_COLOR_DEFINITION.actionAmberHover,
        backgroundPage: GLOBAL_COLOR_DEFINITION.canvasSlateSoft,
        surfaceCard: GLOBAL_COLOR_DEFINITION.pureWhite,
        surfaceOverlay: GLOBAL_COLOR_DEFINITION.pureWhite,
        statusError: GLOBAL_COLOR_DEFINITION.statusErrorRed,
        statusSuccess: GLOBAL_COLOR_DEFINITION.statusSuccessGreen,
        statusWarning: GLOBAL_COLOR_DEFINITION.statusWarningAmber,
        statusInfo: GLOBAL_COLOR_DEFINITION.bridgeLightBlue,
        neutralText: GLOBAL_COLOR_DEFINITION.slateDarkGray,
        neutralMuted: GLOBAL_COLOR_DEFINITION.slateMutedGray,
      },
      spacingSystem: {
        baseUnitQuantity: 4,
        containerMaxWidthQuantity: 1280,
      },
      typographyHierarchy: {
        fontFamilyPrimary: "'Inter', system-ui, sans-serif",
        fontFamilySecondary: "'Lexend', system-ui, sans-serif",
        baseLineHeightNumeric: 1.6,
      },
    },
    accessibilityStandard: {
      isReducedMotionEnabledBoolean: false,
      isHighContrastEnabledBoolean: false,
      minimumTouchAreaSizeQuantity: 44,
    },
  }),
);

/**
 * @domain 1. STRUCTURAL CONTRACTS (Schemas & Types)
 */
export {
  ColorHexSchema,
  DesignSystemSchema,
  TypographyScaleSchema,
} from './lib/schemas/DesignSystem.schema';

export type { IColorHex, IDesignSystem } from './lib/schemas/DesignSystem.schema';

/**
 * @domain 2. INSTITUTIONAL TOKENS
 */
export { GLOBAL_COLOR_DEFINITION } from './lib/tokens/ColorPalette.tokens';
