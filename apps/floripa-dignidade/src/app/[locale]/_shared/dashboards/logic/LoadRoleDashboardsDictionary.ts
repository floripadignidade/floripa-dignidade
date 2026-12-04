/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/dashboards/logic/LoadRoleDashboardsDictionary.ts
 * @section Role Dashboards Logic - Linguistic Dictionary Loader (Atom)
 * @description Cargador resiliente sobre `LoadResilientNamespace` para los paneles por rol.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LoadResilientNamespace } from '../../../logic/CreateResilientDictionaryLoader';
import {
  type IRoleDashboardsI18n,
  RoleDashboardsI18nSchema,
} from '../i18n/schemas/RoleDashboards.i18n.schema';
import { ResolveRoleDashboardsInMemoryFallback } from './RoleDashboardsFallbackDictionaries';

const loadLocalDashboardsSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/dashboards.json');
    case 'en-US':
      return await import('../i18n/en-US/dashboards.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/dashboards.json');
  }
};

/**
 * Carga y valida el diccionario localizado de paneles por rol bajo cascada de 5 niveles.
 *
 * @param localeIdentifier - Código de idioma BCP 47 solicitado.
 * @returns {Promise<IRoleDashboardsI18n>} Diccionario validado e inmutable para paneles por rol.
 */
export const LoadRoleDashboardsDictionary = async (
  localeIdentifier: string,
): Promise<IRoleDashboardsI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'ROLE_DASHBOARDS_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/_shared/dashboards',
    namespaceKeyLiteral: 'dashboards',
    schema: RoleDashboardsI18nSchema,
    loadLocalSiloAction: loadLocalDashboardsSiloAction,
    resolveInMemoryFallbackAction: ResolveRoleDashboardsInMemoryFallback,
  });
