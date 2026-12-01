'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/sections/ValuePropositionGrid.tsx
 * @section Frontpage Section - Value Proposition Grid
 * @description Grilla responsiva con los 3 pilares estratégicos de la portada, etiqueta
 * ARIA localizada (`sectionAriaLabelLiteral`) y telemetría deduplicada en Strict Mode.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { BellRing, HandHeart, ShieldCheck } from 'lucide-react';
import React, { useEffect, useRef } from 'react';

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  FeatureActionCard,
  type TFeatureActionVisualVariant,
} from '../components/FeatureActionCard';
import type { TFeatureActionCardIdentifier } from '../schemas/FrontpageI18n.schema';

export interface IFeatureItemSpecification {
  readonly identifier: TFeatureActionCardIdentifier;
  readonly titleLiteral: string;
  readonly descriptionLiteral: string;
}

export interface IValuePropositionGridProperties {
  readonly sectionAriaLabelLiteral: string;
  readonly featuresCollection: readonly IFeatureItemSpecification[];
}

const GRID_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('VALUE_PROPOSITION_GRID_SECTION');
const GRID_RENDERED_OPERATION_CODE = OperationCodeSchema.parse('VALUE_PROPOSITION_GRID_RENDERED');

const ICON_BY_FEATURE_IDENTIFIER_MAP: ReadonlyMap<TFeatureActionCardIdentifier, React.ReactNode> =
  new Map<TFeatureActionCardIdentifier, React.ReactNode>([
    ['TRANSPARENCY', <ShieldCheck key="transparency" className="h-6 w-6" />],
    ['ALERTS', <BellRing key="alerts" className="h-6 w-6" />],
    ['ACTION', <HandHeart key="action" className="h-6 w-6" />],
  ]);

const VARIANT_BY_FEATURE_IDENTIFIER_MAP: ReadonlyMap<
  TFeatureActionCardIdentifier,
  TFeatureActionVisualVariant
> = new Map<TFeatureActionCardIdentifier, TFeatureActionVisualVariant>([
  ['TRANSPARENCY', 'BLUE'],
  ['ALERTS', 'AMBER'],
  ['ACTION', 'RED'],
]);

/**
 * Renderiza la matriz de pilares estratégicos de portada con iconos Lucide y tarjetas accesibles.
 */
export const ValuePropositionGrid: React.FC<IValuePropositionGridProperties> = ({
  sectionAriaLabelLiteral,
  featuresCollection,
}) => {
  const hasEmittedMountSignalReference = useRef<boolean>(false);

  useEffect(() => {
    if (hasEmittedMountSignalReference.current) {
      return;
    }
    hasEmittedMountSignalReference.current = true;

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'DEBUG',
      moduleIdentifierLiteral: GRID_MODULE_IDENTIFIER,
      operationCodeLiteral: GRID_RENDERED_OPERATION_CODE,
      correlationIdentifier: ResolveCorrelationIdentifier(),
      messageContentLiteral: 'Matriz de pilares estratégicos montada en portada.',
      semanticIntentTag: 'UI_GRID_MOUNT',
      contextMetadataSnapshot: Object.freeze({
        featuresQuantity: featuresCollection.length,
      }),
    });
  }, [featuresCollection.length]);

  return (
    <section aria-label={sectionAriaLabelLiteral} className="py-16 lg:py-24">
      <div className="container-standard">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {featuresCollection.map((featureItem) => (
            <FeatureActionCard
              key={featureItem.identifier}
              featureIdentifierLiteral={featureItem.identifier}
              headlineTitleLiteral={featureItem.titleLiteral}
              contentDescriptionLiteral={featureItem.descriptionLiteral}
              visualVariantLiteral={
                VARIANT_BY_FEATURE_IDENTIFIER_MAP.get(featureItem.identifier) ?? 'BLUE'
              }
              graphicIconNode={
                ICON_BY_FEATURE_IDENTIFIER_MAP.get(featureItem.identifier) ?? (
                  <ShieldCheck className="h-6 w-6" />
                )
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
};
