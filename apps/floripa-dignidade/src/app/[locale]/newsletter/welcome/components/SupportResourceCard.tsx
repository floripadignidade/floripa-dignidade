'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/newsletter/welcome/components/SupportResourceCard.tsx
 * @section Newsletter Welcome - Support Resource Card (Molecule)
 * @description Tarjeta accesible de recurso institucional con jerarquía semántica `<h2>`,
 * navegación `<Link>` opcional compatible con `typedRoutes`, memoización de contrato Zod
 * y telemetría deduplicada bajo React 19 Strict Mode.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import Link from 'next/link';
import React, { useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

export const SupportResourceCardSchema = z
  .object({
    iconNode: z.custom<React.ReactNode>(),
    headlineLiteral: z.string().trim().min(1),
    descriptionLiteral: z.string().trim().min(1),
    targetHrefLiteral: z.string().trim().min(1).optional(),
  })
  .readonly();

export type ISupportResourceCardProperties = z.infer<typeof SupportResourceCardSchema>;

const CARD_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('WELCOME_SUPPORT_RESOURCE_CARD');
const CARD_EXPOSED_OPERATION_CODE = OperationCodeSchema.parse('SUPPORT_RESOURCE_EXPOSED');

/**
 * Tarjeta interactiva y accesible de enlace hacia recursos de prensa o fiscalización.
 */
export const SupportResourceCard: React.FC<ISupportResourceCardProperties> = (unvalidatedProps) => {
  const { iconNode, headlineLiteral, descriptionLiteral, targetHrefLiteral } = useMemo(
    () => SupportResourceCardSchema.parse(unvalidatedProps),
    [unvalidatedProps],
  );

  const hasReportedExposureReference = useRef<boolean>(false);

  useEffect(() => {
    if (hasReportedExposureReference.current) {
      return;
    }
    hasReportedExposureReference.current = true;

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: CARD_MODULE_IDENTIFIER,
      operationCodeLiteral: CARD_EXPOSED_OPERATION_CODE,
      correlationIdentifier: ResolveCorrelationIdentifier(),
      messageContentLiteral: `Recurso de soporte ciudadano expuesto: [${headlineLiteral}].`,
      semanticIntentTag: 'UI_SUPPORT_RESOURCE_EXPOSURE',
      contextMetadataSnapshot: Object.freeze({
        headlineLiteral,
        ...(targetHrefLiteral !== undefined && { targetHrefLiteral }),
      }),
    });
  }, [headlineLiteral, targetHrefLiteral]);

  const cardBodyMarkup = (
    <div className="flex h-full flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all hover:border-navy-900/30 hover:shadow-md">
      <div
        className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-navy-900"
        aria-hidden="true"
      >
        {iconNode}
      </div>
      <h2 className="font-display text-base font-bold text-navy-900">{headlineLiteral}</h2>
      <p className="text-sm leading-relaxed text-slate-600">{descriptionLiteral}</p>
    </div>
  );

  if (targetHrefLiteral !== undefined) {
    return (
      <Link
        href={{ pathname: targetHrefLiteral }}
        className="touch-target-min block rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-500"
      >
        {cardBodyMarkup}
      </Link>
    );
  }

  return cardBodyMarkup;
};
