/**
 * @file apps/floripa-dignidade/src/app/[locale]/logic/CreateResilientDictionaryLoader.ts
 * @section Application i18n Logic - Unified 5-Level Resilient Dictionary Loader (DRY)
 * @description Factoría única compatible con análisis estático de Next.js 16 / Turbopack
 * para resolver diccionarios siguiendo la cascada de 5 niveles de ADR 0030:
 * `1) Weaver compilado (<locale>.json)` -> `2) Silo JSON local` -> `3) Idioma base` ->
 * `4) pt-BR por defecto` -> `5) Respaldo inmutable en memoria`, con telemetría SRE
 * congelada y sin casteos inseguros.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { z } from 'zod';

import {
  ACTIVE_LOCALES_ENTRIES_COLLECTION,
  DEFAULT_LOCALE_IDENTIFIER,
} from '@floripa-dignidade/contracts';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

export interface IResilientNamespaceLoaderParameters<TDictionary> {
  readonly requestedLocaleLiteral: string;
  readonly moduleIdentifierLiteral: string;
  readonly weaverModuleKeyLiteral: string;
  readonly namespaceKeyLiteral: string;
  readonly schema: z.ZodType<TDictionary>;
  readonly loadLocalSiloAction: (localeIdentifier: string) => Promise<unknown>;
  readonly resolveInMemoryFallbackAction: (localeIdentifier: string) => TDictionary;
  readonly fallbackOperationCodeLiteral?: string;
}

const DEFAULT_FALLBACK_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'DICTIONARY_FALLBACK_ACTIVATED',
);

const isPlainRecord = (candidate: unknown): candidate is Readonly<Record<string, unknown>> =>
  typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate);

const unwrapCompiledModulePayload = (
  compiledRoot: unknown,
  weaverModuleKeyLiteral: string,
  namespaceKeyLiteral: string,
): unknown => {
  if (!isPlainRecord(compiledRoot)) {
    return undefined;
  }

  const rootPayload = isPlainRecord(compiledRoot['default'])
    ? compiledRoot['default']
    : compiledRoot;
  const moduleEntry = rootPayload[weaverModuleKeyLiteral];
  if (!isPlainRecord(moduleEntry)) {
    return undefined;
  }

  return moduleEntry[namespaceKeyLiteral] ?? moduleEntry;
};

const loadCompiledDictionaryByLocaleAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../../i18n/dictionaries/es-ES.json');
    case 'en-US':
      return await import('../../i18n/dictionaries/en-US.json');
    case 'pt-BR':
    default:
      return await import('../../i18n/dictionaries/pt-BR.json');
  }
};

const buildLocaleCascadeCollection = (requestedLocaleLiteral: string): readonly string[] => {
  const cascadeList: string[] = [];
  const pushUniqueLocale = (candidateLiteral: string | undefined): void => {
    if (candidateLiteral && !cascadeList.includes(candidateLiteral)) {
      cascadeList.push(candidateLiteral);
    }
  };

  pushUniqueLocale(requestedLocaleLiteral);
  const baseLanguageLiteral = requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? '';
  const activeSiblingEntry = ACTIVE_LOCALES_ENTRIES_COLLECTION.find(
    (entry) => entry.localeCodeLiteral.toLowerCase().split('-')[0] === baseLanguageLiteral,
  );
  pushUniqueLocale(activeSiblingEntry?.localeCodeLiteral);
  pushUniqueLocale(DEFAULT_LOCALE_IDENTIFIER);

  return Object.freeze(cascadeList);
};

const emitDictionaryFallbackSignalAction = (
  moduleIdentifier: ModuleIdentifier,
  operationCode: OperationCode,
  requestedLocaleLiteral: string,
  resolvedLocaleLiteral: string,
  sourceTierLiteral: string,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: moduleIdentifier,
    operationCodeLiteral: operationCode,
    correlationIdentifier: ResolveCorrelationIdentifier(),
    messageContentLiteral:
      `Respaldo lingüístico aplicado en [${moduleIdentifier}]: ` +
      `[${requestedLocaleLiteral}] -> [${resolvedLocaleLiteral}] vía [${sourceTierLiteral}].`,
    semanticIntentTag: 'I18N_RESILIENT_FALLBACK',
    contextMetadataSnapshot: Object.freeze({
      requestedLocaleLiteral,
      resolvedLocaleLiteral,
      sourceTierLiteral,
    }),
  });
};

const tryResolveFromCompiledWeaverAction = async <TDictionary>(
  candidateLocaleLiteral: string,
  weaverModuleKeyLiteral: string,
  namespaceKeyLiteral: string,
  schema: z.ZodType<TDictionary>,
): Promise<TDictionary | null> => {
  try {
    const compiledRoot = await loadCompiledDictionaryByLocaleAction(candidateLocaleLiteral);
    const unwrappedCompiled = unwrapCompiledModulePayload(
      compiledRoot,
      weaverModuleKeyLiteral,
      namespaceKeyLiteral,
    );
    const compiledValidation = schema.safeParse(unwrappedCompiled);
    return compiledValidation.success ? compiledValidation.data : null;
  } catch {
    return null;
  }
};

const tryResolveFromLocalSiloAction = async <TDictionary>(
  candidateLocaleLiteral: string,
  loadLocalSiloAction: (localeIdentifier: string) => Promise<unknown>,
  schema: z.ZodType<TDictionary>,
): Promise<TDictionary | null> => {
  try {
    const rawLocalModule = await loadLocalSiloAction(candidateLocaleLiteral);
    const localPayload = isPlainRecord(rawLocalModule)
      ? (rawLocalModule['default'] ?? rawLocalModule)
      : rawLocalModule;
    const localValidation = schema.safeParse(localPayload);
    return localValidation.success ? localValidation.data : null;
  } catch {
    return null;
  }
};

/**
 * Resuelve un diccionario localizado bajo cascada resiliente de 5 niveles y validación Zod.
 */
export const LoadResilientNamespace = async <TDictionary>(
  parametersSnapshot: IResilientNamespaceLoaderParameters<TDictionary>,
): Promise<TDictionary> => {
  const {
    requestedLocaleLiteral,
    moduleIdentifierLiteral,
    weaverModuleKeyLiteral,
    namespaceKeyLiteral,
    schema,
    loadLocalSiloAction,
    resolveInMemoryFallbackAction,
    fallbackOperationCodeLiteral,
  } = parametersSnapshot;

  const moduleIdentifier = ModuleIdentifierSchema.parse(moduleIdentifierLiteral);
  const fallbackOperationCode = fallbackOperationCodeLiteral
    ? OperationCodeSchema.parse(fallbackOperationCodeLiteral)
    : DEFAULT_FALLBACK_OPERATION_CODE;

  const cascadeCollection = buildLocaleCascadeCollection(requestedLocaleLiteral);

  for (const candidateLocaleLiteral of cascadeCollection) {
    const compiledDictionary = await tryResolveFromCompiledWeaverAction(
      candidateLocaleLiteral,
      weaverModuleKeyLiteral,
      namespaceKeyLiteral,
      schema,
    );
    if (compiledDictionary !== null) {
      if (candidateLocaleLiteral !== requestedLocaleLiteral) {
        emitDictionaryFallbackSignalAction(
          moduleIdentifier,
          fallbackOperationCode,
          requestedLocaleLiteral,
          candidateLocaleLiteral,
          'COMPILED_WEAVER_CASCADE',
        );
      }
      return compiledDictionary;
    }

    const localDictionary = await tryResolveFromLocalSiloAction(
      candidateLocaleLiteral,
      loadLocalSiloAction,
      schema,
    );
    if (localDictionary !== null) {
      emitDictionaryFallbackSignalAction(
        moduleIdentifier,
        fallbackOperationCode,
        requestedLocaleLiteral,
        candidateLocaleLiteral,
        'LOCAL_SILO_FALLBACK',
      );
      return localDictionary;
    }
  }

  emitDictionaryFallbackSignalAction(
    moduleIdentifier,
    fallbackOperationCode,
    requestedLocaleLiteral,
    DEFAULT_LOCALE_IDENTIFIER,
    'IN_MEMORY_FALLBACK',
  );
  return resolveInMemoryFallbackAction(requestedLocaleLiteral);
};
