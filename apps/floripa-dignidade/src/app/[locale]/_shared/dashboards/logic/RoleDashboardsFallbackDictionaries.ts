/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/dashboards/logic/RoleDashboardsFallbackDictionaries.ts
 * @section Role Dashboards Logic - In-Memory Fallbacks (Atom)
 * @description Proveedor de respaldos lingüísticos inmutables para los paneles por rol,
 * validados contra `RoleDashboardsI18nSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER } from '@floripa-dignidade/contracts';

import englishDictionaryJson from '../i18n/en-US/dashboards.json';
import spanishDictionaryJson from '../i18n/es-ES/dashboards.json';
import portugueseDictionaryJson from '../i18n/pt-BR/dashboards.json';
import {
  type IRoleDashboardsI18n,
  RoleDashboardsI18nSchema,
} from '../i18n/schemas/RoleDashboards.i18n.schema';

const DEFAULT_BASE_LANGUAGE_LITERAL = DEFAULT_LOCALE_IDENTIFIER.split('-')[0] ?? 'pt';

const FALLBACKS_BY_LANGUAGE_MAP: ReadonlyMap<string, IRoleDashboardsI18n> = new Map<
  string,
  IRoleDashboardsI18n
>([
  ['pt', RoleDashboardsI18nSchema.parse(portugueseDictionaryJson)],
  ['es', RoleDashboardsI18nSchema.parse(spanishDictionaryJson)],
  ['en', RoleDashboardsI18nSchema.parse(englishDictionaryJson)],
]);

/**
 * Resuelve el diccionario de respaldo inmutable en memoria para paneles especializados.
 */
export const ResolveRoleDashboardsInMemoryFallback = (
  requestedLocaleLiteral: string,
): IRoleDashboardsI18n => {
  const baseLanguageLiteral =
    requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? DEFAULT_BASE_LANGUAGE_LITERAL;

  return (
    FALLBACKS_BY_LANGUAGE_MAP.get(baseLanguageLiteral) ??
    (FALLBACKS_BY_LANGUAGE_MAP.get('pt') as IRoleDashboardsI18n)
  );
};
