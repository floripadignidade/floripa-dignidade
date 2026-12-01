/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/BuildPublicReactionPayload.ts
 * @section Interaction Logic - Public Reaction Payload Builder (Atom)
 * @description Átomo de lógica pura encargado de ensamblar el payload inmutable de una
 * reacción cívica antes de su validación contra `PublicReactionSchema`, permitiendo
 * parametrizar el contexto territorial y normalizando la identidad desde `@floripa-dignidade/contracts`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IUserIdentity } from '@floripa-dignidade/contracts';

const DEFAULT_TERRITORIAL_CONTEXT_LITERAL = 'FLORIANÓPOLIS_GLOBAL';
const DEFAULT_ANONYMOUS_ALIAS_LITERAL = 'Cidadão Anônimo';

/**
 * Contrato inmutable del payload previo a su validación por `PublicReactionSchema`.
 */
export interface IRawPublicReactionPayload {
  readonly interactionIdentifier: string;
  readonly targetEntityIdentifier: string;
  readonly evaluatorIdentityIdentifier: string | null;
  readonly interactionPolarityNumeric: number;
  readonly semanticEmoticonIntention: string | undefined;
  readonly evaluatorPublicAliasLiteral: string;
  readonly evaluatorAvatarSourceUrl: string | null;
  readonly territorialContextLiteral: string;
  readonly occurrenceTimestampISO: string;
}

/**
 * Ensambla el objeto de datos inmutable para una interacción social ciudadana.
 *
 * @param targetEntityIdentifier - UUID v4 de la entidad auditada que recibe la reacción.
 * @param polarityNumeric - Polaridad numérica (`1` apoyo, `-1` rechazo, `0` neutral).
 * @param activeCitizenIdentitySnapshot - Perfil ciudadano opcional (`IUserIdentity`).
 * @param emoticonIntentionLiteral - Intención semántica visual opcional.
 * @param territorialContextLiteral - Contexto territorial opcional (distrito o municipio).
 * @returns {IRawPublicReactionPayload} Payload congelado listo para validación Zod.
 */
export const BuildPublicReactionPayload = (
  targetEntityIdentifier: string,
  polarityNumeric: number,
  activeCitizenIdentitySnapshot?: IUserIdentity,
  emoticonIntentionLiteral?: string,
  territorialContextLiteral?: string,
): IRawPublicReactionPayload => {
  const normalizedTerritorialContextLiteral =
    typeof territorialContextLiteral === 'string' && territorialContextLiteral.trim().length > 0
      ? territorialContextLiteral.trim()
      : DEFAULT_TERRITORIAL_CONTEXT_LITERAL;

  return Object.freeze({
    interactionIdentifier: globalThis.crypto.randomUUID(),
    targetEntityIdentifier,
    evaluatorIdentityIdentifier: activeCitizenIdentitySnapshot?.identityIdentifier ?? null,
    interactionPolarityNumeric: polarityNumeric,
    semanticEmoticonIntention: emoticonIntentionLiteral,
    evaluatorPublicAliasLiteral:
      activeCitizenIdentitySnapshot?.anonymizedPublicNameLiteral ?? DEFAULT_ANONYMOUS_ALIAS_LITERAL,
    evaluatorAvatarSourceUrl: null,
    territorialContextLiteral: normalizedTerritorialContextLiteral,
    occurrenceTimestampISO: new Date().toISOString(),
  });
};
