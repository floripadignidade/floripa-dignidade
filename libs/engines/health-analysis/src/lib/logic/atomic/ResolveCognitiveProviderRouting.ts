/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/ResolveCognitiveProviderRouting.ts
 * @section Cognitive Logic - Provider Routing & Credential Priority Resolver (Atom)
 * @description Resuelve dinámicamente la disponibilidad de credenciales cognitivas y
 * ordena la cadena de conmutación (`GROQ`, `OPENROUTER`, `GOOGLE_GEMINI`, `HUGGING_FACE`)
 * junto con los alias elásticos (`OPENAI`, `ANTHROPIC`, `LOCAL_SLM`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Resiliencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';

import type { TAIProvider } from '../../schemas/Inference.schema';

/**
 * Proveedores físicos reales de inferencia ordenados por disponibilidad gratuita y velocidad.
 */
export const COGNITIVE_PHYSICAL_PROVIDER_PRIORITY = Object.freeze([
  'GROQ',
  'OPENROUTER',
  'GOOGLE_GEMINI',
  'HUGGING_FACE',
] as const);

export type TPhysicalCognitiveProvider = (typeof COGNITIVE_PHYSICAL_PROVIDER_PRIORITY)[number];

const ALIAS_PROVIDER_DEFAULT_PHYSICAL_MAPPING: Readonly<
  Record<Exclude<TAIProvider, TPhysicalCognitiveProvider>, TPhysicalCognitiveProvider>
> = Object.freeze({
  OPENAI: 'GROQ',
  ANTHROPIC: 'OPENROUTER',
  LOCAL_SLM: 'HUGGING_FACE',
});

const CREDENTIAL_ENV_KEY_BY_PROVIDER: Readonly<Record<TPhysicalCognitiveProvider, string>> =
  Object.freeze({
    GROQ: 'GROQ_API_KEY',
    OPENROUTER: 'OPENROUTER_API_KEY',
    GOOGLE_GEMINI: 'GOOGLE_GEMINI_API_KEY',
    HUGGING_FACE: 'HUGGING_FACE_API_TOKEN',
  });

const isNonEmptyConfiguredValueBoolean = (candidateValue: string | undefined): boolean =>
  typeof candidateValue === 'string' && candidateValue.trim().length > 0;

/**
 * Verifica si un identificador corresponde a un proveedor físico directo y no a un alias.
 */
export const isPhysicalCognitiveProviderAction = (
  providerLiteral: TAIProvider,
): providerLiteral is TPhysicalCognitiveProvider =>
  providerLiteral === 'GROQ' ||
  providerLiteral === 'OPENROUTER' ||
  providerLiteral === 'GOOGLE_GEMINI' ||
  providerLiteral === 'HUGGING_FACE';

/**
 * Determina si un proveedor físico posee credenciales configuradas en el entorno actual.
 */
export const IsCognitiveProviderConfigured = (
  providerLiteral: TPhysicalCognitiveProvider,
  environmentSnapshot: Readonly<Record<string, string | undefined>> = GatherEnvironmentMetadata(),
): boolean =>
  isNonEmptyConfiguredValueBoolean(
    environmentSnapshot[CREDENTIAL_ENV_KEY_BY_PROVIDER[providerLiteral]],
  );

/**
 * Resuelve el proveedor cognitivo predeterminado priorizando proveedores gratuitos configurados.
 */
export const ResolveDefaultCognitiveProvider = (): TPhysicalCognitiveProvider => {
  const environmentSnapshot = GatherEnvironmentMetadata();

  return (
    COGNITIVE_PHYSICAL_PROVIDER_PRIORITY.find((providerLiteral) =>
      IsCognitiveProviderConfigured(providerLiteral, environmentSnapshot),
    ) ?? 'GROQ'
  );
};

/**
 * Mapea un proveedor o alias hacia el proveedor físico efectivo según credenciales disponibles.
 */
export const ResolveEffectivePhysicalProvider = (
  requestedProviderLiteral: TAIProvider,
  environmentSnapshot: Readonly<Record<string, string | undefined>> = GatherEnvironmentMetadata(),
): TPhysicalCognitiveProvider => {
  if (isPhysicalCognitiveProviderAction(requestedProviderLiteral)) {
    return requestedProviderLiteral;
  }

  const mappedDefaultProvider = ALIAS_PROVIDER_DEFAULT_PHYSICAL_MAPPING[requestedProviderLiteral];
  if (IsCognitiveProviderConfigured(mappedDefaultProvider, environmentSnapshot)) {
    return mappedDefaultProvider;
  }

  return (
    COGNITIVE_PHYSICAL_PROVIDER_PRIORITY.find((providerLiteral) =>
      IsCognitiveProviderConfigured(providerLiteral, environmentSnapshot),
    ) ?? mappedDefaultProvider
  );
};

/**
 * Construye la cadena ordenada de proveedores físicos activos para ejecución y failover.
 */
export const ResolveActiveCognitiveProvidersChain = (
  primaryProviderLiteral: TAIProvider,
): readonly TPhysicalCognitiveProvider[] => {
  const environmentSnapshot = GatherEnvironmentMetadata();
  const effectivePrimaryProvider = ResolveEffectivePhysicalProvider(
    primaryProviderLiteral,
    environmentSnapshot,
  );

  const configuredSecondaryProvidersCollection = COGNITIVE_PHYSICAL_PROVIDER_PRIORITY.filter(
    (candidateProvider) =>
      candidateProvider !== effectivePrimaryProvider &&
      IsCognitiveProviderConfigured(candidateProvider, environmentSnapshot),
  );

  return Object.freeze([effectivePrimaryProvider, ...configuredSecondaryProvidersCollection]);
};

/**
 * Resuelve el primer proveedor físico secundario configurado para conmutación.
 */
export const ResolveSecondaryFailoverProvider = (
  primaryProviderLiteral: TAIProvider,
): TAIProvider => {
  const activeProvidersChain = ResolveActiveCognitiveProvidersChain(primaryProviderLiteral);
  if (activeProvidersChain.length > 1 && activeProvidersChain[1] !== undefined) {
    return activeProvidersChain[1];
  }

  return activeProvidersChain[0] === 'GROQ' ? 'OPENROUTER' : 'GROQ';
};
