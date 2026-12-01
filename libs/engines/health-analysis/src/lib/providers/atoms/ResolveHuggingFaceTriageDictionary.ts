/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ResolveHuggingFaceTriageDictionary.ts
 * @section AI Providers - Hugging Face Triage Dictionary Resolver (Atom)
 * @description Resuelve y valida contra `HuggingFaceTriageI18nSchema` el diccionario
 * localizado de triaje HTTP utilizando la factoría DRY institucional.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010 (Disponibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { CreateBaseLanguageDictionaryResolver } from '../../i18n/CreateBaseLanguageDictionaryResolver';
import englishDictionarySnapshot from '../../i18n/en-US/huggingFaceTriage.json';
import spanishDictionarySnapshot from '../../i18n/es-ES/huggingFaceTriage.json';
import portugueseDictionarySnapshot from '../../i18n/pt-BR/huggingFaceTriage.json';
import {
  HuggingFaceTriageI18nSchema,
  type IHuggingFaceTriageI18n,
} from '../../i18n/schemas/HuggingFaceTriage.i18n.schema';

/**
 * Resuelve el diccionario de triaje para un código BCP 47 dado.
 *
 * @param requestedLocaleLiteral - Identificador BCP 47 activo en la invocación.
 * @returns {IHuggingFaceTriageI18n} Diccionario inmutable y validado por Zod.
 */
export const ResolveHuggingFaceTriageDictionary: (
  requestedLocaleLiteral?: string,
) => IHuggingFaceTriageI18n = CreateBaseLanguageDictionaryResolver(HuggingFaceTriageI18nSchema, {
  pt: portugueseDictionarySnapshot,
  es: spanishDictionarySnapshot,
  en: englishDictionarySnapshot,
});
