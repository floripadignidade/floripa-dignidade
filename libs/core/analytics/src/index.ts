/**
 * @file libs/core/analytics/src/index.ts
 * @section Core Analytics - Package Entry Point
 * @description Único punto de exportación autorizado para la captura no bloqueante de eventos
 * de comportamiento ciudadano y métricas de rendimiento (Core Web Vitals).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión publicada del módulo de analítica de comportamiento. */
export const CORE_ANALYTICS_VERSION = '1.3.1';

/** Contratos estructurales inmutables de eventos y usuarios. */
export { AnalyticsEventSchema, UserIdentifierSchema } from './lib/schemas/AnalyticsEvent.schema';

export type { IAnalyticsEvent, UserIdentifier } from './lib/schemas/AnalyticsEvent.schema';

/** Contratos lingüísticos del diccionario de analítica. */
export { AnalyticsI18nSchema } from './lib/i18n/AnalyticsI18n.schema';

export type { IAnalyticsI18n } from './lib/i18n/AnalyticsI18n.schema';

/** Orquestador público de captura y programación en ocio de CPU. */
export { CaptureAnalyticsEvent } from './lib/captureAnalyticsEvent';
