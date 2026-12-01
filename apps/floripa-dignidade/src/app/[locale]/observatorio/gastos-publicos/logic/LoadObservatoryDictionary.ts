/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/LoadObservatoryDictionary.ts
 * @section Observatory Logic - Linguistic Dictionary Loader (Atom)
 * @description Cargador resiliente de diccionarios del Observatorio sobre
 * `LoadResilientNamespace` con imports estáticamente analizables por Turbopack.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LoadResilientNamespace } from '../../../logic/CreateResilientDictionaryLoader';
import { type IObservatoryI18n, ObservatoryI18nSchema } from '../../i18n/ObservatoryI18n.schema';
import { ResolveObservatoryInMemoryFallback } from './ObservatoryFallbackDictionaries';

const loadLocalObservatorySiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../../i18n/es-ES/observatory.json');
    case 'en-US':
      return await import('../../i18n/en-US/observatory.json');
    case 'pt-BR':
    default:
      return await import('../../i18n/pt-BR/observatory.json');
  }
};

/**
 * Carga y valida el diccionario localizado del Observatorio bajo cascada de 5 niveles.
 */
export const LoadObservatoryDictionary = async (
  localeIdentifier: string,
): Promise<IObservatoryI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'OBSERVATORY_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/observatorio',
    namespaceKeyLiteral: 'observatory',
    schema: ObservatoryI18nSchema,
    loadLocalSiloAction: loadLocalObservatorySiloAction,
    resolveInMemoryFallbackAction: ResolveObservatoryInMemoryFallback,
  });
