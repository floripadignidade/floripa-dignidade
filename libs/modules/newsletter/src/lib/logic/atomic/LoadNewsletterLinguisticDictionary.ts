/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/LoadNewsletterLinguisticDictionary.ts
 * @section Newsletter Logic - Resilient Linguistic Loader (Atom)
 * @description Carga y certifica mediante Zod (`NewsletterI18nSchema`) el diccionario
 * estático de traducciones para el flujo Double Opt-In del boletín, aplicando la cascada
 * de ADR 0030 (`SUPPORTED_LOCALES_REGISTRY`) con compatibilidad total Edge/Turbopack.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010 (Confiabilidad y Disponibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALES_REGISTRY,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import englishDictionarySnapshot from '../../i18n/en-US.json';
import spanishDictionarySnapshot from '../../i18n/es-ES.json';
import { type INewsletterI18n, NewsletterI18nSchema } from '../../i18n/NewsletterI18n.schema';
import portugueseDictionarySnapshot from '../../i18n/pt-BR.json';

const LOADER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('NEWSLETTER_LINGUISTIC_LOADER_ATOM');
const LOAD_DICTIONARY_OPERATION_CODE = OperationCodeSchema.parse('LOAD_NEWSLETTER_DICTIONARY');
const FALLBACK_APPLIED_OPERATION_CODE = OperationCodeSchema.parse(
  'NEWSLETTER_LOCALE_FALLBACK_APPLIED',
);

const PORTUGUESE_NEWSLETTER_DICTIONARY: INewsletterI18n = Object.freeze(
  NewsletterI18nSchema.parse(portugueseDictionarySnapshot),
);

const STATIC_DICTIONARIES_BY_LOCALE_MAP: ReadonlyMap<TSupportedLocale, INewsletterI18n> = new Map([
  [SupportedLocaleSchema.parse('pt-BR'), PORTUGUESE_NEWSLETTER_DICTIONARY],
  [
    SupportedLocaleSchema.parse('es-ES'),
    Object.freeze(NewsletterI18nSchema.parse(spanishDictionarySnapshot)),
  ],
  [
    SupportedLocaleSchema.parse('en-US'),
    Object.freeze(NewsletterI18nSchema.parse(englishDictionarySnapshot)),
  ],
]);

const resolveCandidateLocaleTag = (rawLocaleCandidate: string | undefined): TSupportedLocale => {
  if (!rawLocaleCandidate || rawLocaleCandidate.trim() === '') {
    return DEFAULT_LOCALE_IDENTIFIER;
  }

  const normalizedTagLiteral = rawLocaleCandidate.trim().replace(/_/g, '-');
  const exactMatchResult = SupportedLocaleSchema.safeParse(normalizedTagLiteral);
  if (exactMatchResult.success) {
    return exactMatchResult.data;
  }

  const baseLanguageCodeLiteral = normalizedTagLiteral.split('-')[0]?.toLowerCase();
  const baseLanguageActiveEntry = SUPPORTED_LOCALES_REGISTRY.find(
    (entrySnapshot) =>
      entrySnapshot.isEnabledBoolean &&
      entrySnapshot.iso639LanguageCodeLiteral.toLowerCase() === baseLanguageCodeLiteral,
  );

  return baseLanguageActiveEntry !== undefined
    ? SupportedLocaleSchema.parse(baseLanguageActiveEntry.localeCodeLiteral)
    : DEFAULT_LOCALE_IDENTIFIER;
};

/**
 * Carga y valida el diccionario lingüístico del boletín conforme al locale solicitado.
 *
 * @param requestedLocaleIdentifierLiteral - Código BCP 47 recibido en la solicitud.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {Promise<INewsletterI18n>} Diccionario validado y congelado para despacho.
 */
export const LoadNewsletterLinguisticDictionary = async (
  requestedLocaleIdentifierLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<INewsletterI18n> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const targetLocaleLiteral = resolveCandidateLocaleTag(requestedLocaleIdentifierLiteral);

  return await TraceExecutionTime(
    LOADER_MODULE_IDENTIFIER,
    LOAD_DICTIONARY_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<INewsletterI18n> => {
      const normalizedInputLiteral = requestedLocaleIdentifierLiteral?.trim() ?? '';
      const resolvedDictionarySnapshot =
        STATIC_DICTIONARIES_BY_LOCALE_MAP.get(targetLocaleLiteral) ??
        PORTUGUESE_NEWSLETTER_DICTIONARY;

      if (normalizedInputLiteral !== '' && targetLocaleLiteral !== normalizedInputLiteral) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'WARNING',
          moduleIdentifierLiteral: LOADER_MODULE_IDENTIFIER,
          operationCodeLiteral: FALLBACK_APPLIED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            `Fallback aplicado para boletín: [${normalizedInputLiteral}] -> ` +
            `[${targetLocaleLiteral}].`,
          semanticIntentTag: 'I18N_FALLBACK_ENGAGED',
          contextMetadataSnapshot: Object.freeze({
            requestedLocaleLiteral: normalizedInputLiteral,
            resolvedLocaleLiteral: targetLocaleLiteral,
          }),
        });
      }

      return resolvedDictionarySnapshot;
    },
  );
};
