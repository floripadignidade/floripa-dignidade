/**
 * @file libs/shared/ui-foundry/src/lib/atoms/global-action-button/constants/ActionButtonStyles.mapping.ts
 * @section Shared UI Foundry - Action Button Styles Mapping
 * @description Catálogo inmutable de clases Tailwind por intención visual para `GlobalActionButton`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ADR 0029, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export type TVisualIntentConfigurationLiteral = 'CONVERSION' | 'STANDARD' | 'OUTLINE' | 'GHOST';

export const ACTION_BUTTON_VARIANT_STYLES_MAPPING: Readonly<
  Record<TVisualIntentConfigurationLiteral, string>
> = Object.freeze({
  CONVERSION: 'bg-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-200',
  STANDARD: 'bg-navy-900 text-white hover:bg-navy-800 shadow-md',
  OUTLINE: 'border-2 border-navy-900 text-navy-900 hover:bg-navy-50',
  GHOST: 'bg-transparent text-slate-600 hover:bg-slate-100',
});

export const ACTION_BUTTON_BASE_STRUCTURAL_STYLES_LITERAL =
  'relative px-8 py-3.5 rounded-full font-bold transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 overflow-hidden touch-target-min';
