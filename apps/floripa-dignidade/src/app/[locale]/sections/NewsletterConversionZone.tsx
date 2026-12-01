'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/sections/NewsletterConversionZone.tsx
 * @section Frontpage Section - Newsletter Conversion Zone
 * @description Zona de captación ciudadana para el boletín oficial Double Opt-In con
 * insignia localizada (`badgeLabelLiteral`) e integración directa de `NewsletterSubscriptionForm`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useEffect, useRef } from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import type { INewsletterSubscriptionFormI18n } from '@floripa-dignidade/shared-ui-contracts';
import { NewsletterSubscriptionForm } from '@floripa-dignidade/shared-ui-foundry';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

export interface INewsletterConversionZoneProperties {
  readonly activeLocaleIdentifier: TSupportedLocale;
  readonly badgeLabelLiteral: string;
  readonly sectionHeadlineLiteral: string;
  readonly sectionDescriptionLiteral: string;
  readonly newsletterFormLabels: INewsletterSubscriptionFormI18n['labels'];
  readonly newsletterFormMessages: INewsletterSubscriptionFormI18n['messages'];
  readonly newsletterFormValidation: INewsletterSubscriptionFormI18n['validation'];
}

const SECTION_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('NEWSLETTER_CONVERSION_ZONE');
const MOUNT_OPERATION_CODE = OperationCodeSchema.parse('CONVERSION_ZONE_RENDERED');

/**
 * Renderiza la sección de suscripción ciudadana con telemetría deduplicada en Strict Mode.
 */
export const NewsletterConversionZone: React.FC<INewsletterConversionZoneProperties> = ({
  activeLocaleIdentifier,
  badgeLabelLiteral,
  sectionHeadlineLiteral,
  sectionDescriptionLiteral,
  newsletterFormLabels,
  newsletterFormMessages,
  newsletterFormValidation,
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
      moduleIdentifierLiteral: SECTION_MODULE_IDENTIFIER,
      operationCodeLiteral: MOUNT_OPERATION_CODE,
      correlationIdentifier: ResolveCorrelationIdentifier(),
      messageContentLiteral: 'Zona de suscripción ciudadana renderizada.',
      semanticIntentTag: 'UI_CONVERSION_ZONE_MOUNT',
      contextMetadataSnapshot: Object.freeze({
        activeLocaleIdentifier,
      }),
    });
  }, [activeLocaleIdentifier]);

  return (
    <section
      aria-labelledby="newsletter-conversion-heading"
      className="border-t border-slate-200 bg-white py-20"
    >
      <div className="container-standard">
        <div className="mx-auto max-w-3xl rounded-2xl border border-navy-900/10 bg-slate-50 p-8 shadow-sm sm:p-12">
          <div className="mb-8 text-center">
            <span className="inline-block rounded-full bg-navy-900/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy-900">
              {badgeLabelLiteral}
            </span>
            <h2
              id="newsletter-conversion-heading"
              className="mt-4 font-display text-2xl font-bold text-navy-900 sm:text-3xl"
            >
              {sectionHeadlineLiteral}
            </h2>
            <p className="mt-3 text-base text-slate-600">{sectionDescriptionLiteral}</p>
          </div>

          <NewsletterSubscriptionForm
            preferredLinguisticLocaleIdentifier={activeLocaleIdentifier}
            translationDictionary={{
              labels: newsletterFormLabels,
              messages: newsletterFormMessages,
              validation: newsletterFormValidation,
            }}
          />
        </div>
      </div>
    </section>
  );
};
