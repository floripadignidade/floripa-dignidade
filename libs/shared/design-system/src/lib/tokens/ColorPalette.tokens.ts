/**
 * @file libs/shared/design-system/src/lib/tokens/ColorPalette.tokens.ts
 * @section Design System - Color Palette Tokens (SSOT)
 * @description Única Fuente de Verdad (SSOT) para la paleta cromática institucional
 * conforme a ADR 0029 y WCAG 2.2 AAA, derivada directamente de `ColorPalette.tokens.json`
 * y validada nominalmente con `ColorHexSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ColorHexSchema, type IColorHex } from '../schemas/DesignSystem.schema';
import colorPaletteTokensJson from './ColorPalette.tokens.json';

const { globalColors } = colorPaletteTokensJson;

/**
 * Definición cromática base validada nominalmente e inmutable (ADR 0029).
 */
export const GLOBAL_COLOR_DEFINITION: Readonly<{
  readonly navyDeepBlue: IColorHex;
  readonly navyDeepBlueDarker: IColorHex;
  readonly oceanBayBlue: IColorHex;
  readonly bridgeLightBlue: IColorHex;
  readonly actionAmberOrange: IColorHex;
  readonly actionAmberHover: IColorHex;
  readonly pureWhite: IColorHex;
  readonly canvasSlateSoft: IColorHex;
  readonly slateDarkGray: IColorHex;
  readonly slateMutedGray: IColorHex;
  readonly statusErrorRed: IColorHex;
  readonly statusSuccessGreen: IColorHex;
  readonly statusWarningAmber: IColorHex;
}> = Object.freeze({
  navyDeepBlue: ColorHexSchema.parse(globalColors.navyDeepBlue),
  navyDeepBlueDarker: ColorHexSchema.parse(globalColors.navyDeepBlueDarker),
  oceanBayBlue: ColorHexSchema.parse(globalColors.oceanBayBlue),
  bridgeLightBlue: ColorHexSchema.parse(globalColors.bridgeLightBlue),
  actionAmberOrange: ColorHexSchema.parse(globalColors.actionAmberOrange),
  actionAmberHover: ColorHexSchema.parse(globalColors.actionAmberHover),
  pureWhite: ColorHexSchema.parse(globalColors.pureWhite),
  canvasSlateSoft: ColorHexSchema.parse(globalColors.canvasSlateSoft),
  slateDarkGray: ColorHexSchema.parse(globalColors.slateDarkGray),
  slateMutedGray: ColorHexSchema.parse(globalColors.slateMutedGray),
  statusErrorRed: ColorHexSchema.parse(globalColors.statusErrorRed),
  statusSuccessGreen: ColorHexSchema.parse(globalColors.statusSuccessGreen),
  statusWarningAmber: ColorHexSchema.parse(globalColors.statusWarningAmber),
});
