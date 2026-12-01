/**
 * @file libs/modules/interaction-engine/src/lib/schemas/PublicReaction.schema.ts
 * @section Interaction Engine - Public Reaction Contract (SSOT)
 * @description Define los contratos Zod inmutables y tipos nominales para la captura de
 * reacciones cívicas (polaridad cuantitativa e intención semántica), protegiendo la
 * privacidad ciudadana bajo LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO 20488 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { IdentityIdentifierSchema } from '@floripa-dignidade/contracts';

/**
 * Identificador nominal único universal para transacciones de interacción pública.
 */
export const PublicReactionIdentifierSchema = z
  .string()
  .uuid({ message: 'INTERACTION_IDENTIFIER_INVALID_UUID' })
  .describe('Identificador único universal (UUID v4) de la interacción ciudadana.')
  .brand<'PublicReactionIdentifier'>();

/**
 * Tipo nominal de identificador de reacción pública.
 */
export type TPublicReactionIdentifier = z.infer<typeof PublicReactionIdentifierSchema>;

/**
 * Identificador nominal único universal de la entidad evaluada (noticia, partida o reporte).
 */
export const TargetEntityIdentifierSchema = z
  .string()
  .uuid({ message: 'TARGET_ENTITY_IDENTIFIER_INVALID_UUID' })
  .describe('Identificador único universal (UUID v4) de la entidad evaluada.')
  .brand<'TargetEntityIdentifier'>();

/**
 * Tipo nominal de identificador de entidad evaluada.
 */
export type TTargetEntityIdentifier = z.infer<typeof TargetEntityIdentifierSchema>;

/**
 * Catálogo inmutable de intenciones semánticas permitidas en reacciones cívicas.
 */
export const EmoticonIntentionSchema = z
  .enum(['RESPECT', 'SOLIDARITY', 'SKEPTICISM', 'INDIGNATION', 'TRANSPARENCY'])
  .describe('Intención semántica seleccionada en la interacción pública.');

/**
 * Tipo unión de intenciones semánticas soportadas.
 */
export type TEmoticonIntention = z.infer<typeof EmoticonIntentionSchema>;

/**
 * Contrato maestro inmutable para un pulso de interacción cívica.
 */
export const PublicReactionSchema = z
  .object({
    interactionIdentifier: PublicReactionIdentifierSchema,
    targetEntityIdentifier: TargetEntityIdentifierSchema,
    evaluatorIdentityIdentifier: IdentityIdentifierSchema.nullable().describe(
      'Identificador de la identidad autenticada o null para interacción anónima.',
    ),
    interactionPolarityNumeric: z
      .number()
      .finite()
      .min(-1)
      .max(1)
      .describe('Valor de polaridad: 1 (Apoyo), -1 (Rechazo), 0 (Neutral).'),
    semanticEmoticonIntention: EmoticonIntentionSchema.optional().describe(
      'Intención semántica cualitativa opcional asociada a la reacción.',
    ),
    evaluatorPublicAliasLiteral: z
      .string()
      .trim()
      .min(1)
      .default('Cidadão Anônimo')
      .describe('Alias público anonimizado del ciudadano emisor.'),
    evaluatorAvatarSourceUrl: z
      .string()
      .url()
      .nullable()
      .optional()
      .describe('URL opcional de avatar público cuando existe identidad verificada.'),
    territorialContextLiteral: z
      .string()
      .trim()
      .min(1)
      .default('FLORIANÓPOLIS_GLOBAL')
      .describe('Contexto territorial anonimizado (distrito o jurisdicción).'),
    occurrenceTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de generación de la interacción.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de una reacción ciudadana pública.');

/**
 * Tipo inmutable inferido de una reacción ciudadana validada.
 */
export type IPublicReaction = z.infer<typeof PublicReactionSchema>;
