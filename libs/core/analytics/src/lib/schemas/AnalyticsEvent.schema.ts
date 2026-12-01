/**
 * @file libs/core/analytics/src/lib/schemas/AnalyticsEvent.schema.ts
 * @section Analytics Contracts - Event & Identity Schemas
 * @description Define los contratos estructurales inmutables para la captura de eventos
 * de comportamiento ciudadano y métricas Core Web Vitals, manteniendo compatibilidad directa
 * con `.unwrap()` en el gateway receptor `/api/analytics/events`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/** Identificador UUID v4 nominal del usuario autenticado para correlación analítica. */
export const UserIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador UUID v4 único del usuario autenticado.')
  .brand<'UserIdentifier'>();

export type UserIdentifier = z.infer<typeof UserIdentifierSchema>;

/** Contrato estructural inmutable de un evento analítico capturado en cliente. */
export const AnalyticsEventSchema = z
  .object({
    eventName: z
      .enum([
        'PAGE_VIEW',
        'CLICK',
        'SCROLL_DEPTH',
        'WEB_VITALS_LCP',
        'WEB_VITALS_INP',
        'WEB_VITALS_CLS',
      ])
      .describe('Categoría estandarizada del evento analítico.'),

    userIdentifier: UserIdentifierSchema.optional().describe(
      'Identificador del usuario en caso de sesión autenticada.',
    ),

    eventPayload: z
      .record(z.string(), z.unknown())
      .describe('Carga útil del evento (coordenadas, métricas de rendimiento, rutas).'),

    capturedAtMilliseconds: z
      .number()
      .finite()
      .nonnegative()
      .describe(
        'Marca temporal Epoch en milisegundos generada en el momento exacto de la interacción.',
      ),
  })
  .describe('Evento analítico validado de comportamiento o Core Web Vitals.')
  .readonly();

export type IAnalyticsEvent = z.infer<typeof AnalyticsEventSchema>;
