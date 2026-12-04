'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryCognitiveRiskBadge.tsx
 * @section Observatory UI - Live Cognitive Risk Badge (Molecule)
 * @description Insignia accesible WCAG 2.2 AAA que muestra el nivel de riesgo fiscal
 * auditado en vivo por `@floripa-dignidade/health-analysis-engine` (Groq Cloud).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { AlertTriangle, BrainCircuit, ShieldCheck } from 'lucide-react';
import React from 'react';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';
import type { IObservatoryCognitiveRiskSnapshot } from '../logic/EvaluateObservatoryCognitiveRisk';

interface IObservatoryCognitiveRiskBadgeProperties {
  readonly riskSnapshot: IObservatoryCognitiveRiskSnapshot;
  readonly riskLabels: IObservatoryI18n['cognitiveRisk'];
}

/**
 * Insignia de riesgo presupuestario auditada por inteligencia artificial.
 */
export const ObservatoryCognitiveRiskBadge: React.FC<IObservatoryCognitiveRiskBadgeProperties> = ({
  riskSnapshot,
  riskLabels,
}) => {
  const tierLabelLiteral =
    riskSnapshot.riskTierLiteral === 'ELEVATED'
      ? riskLabels.elevatedRiskLabelLiteral
      : riskSnapshot.riskTierLiteral === 'MODERATE'
        ? riskLabels.moderateRiskLabelLiteral
        : riskLabels.lowRiskLabelLiteral;

  const containerStyleLiteral =
    riskSnapshot.riskTierLiteral === 'ELEVATED'
      ? 'border-red-300 bg-red-50 text-red-900'
      : riskSnapshot.riskTierLiteral === 'MODERATE'
        ? 'border-amber-300 bg-amber-50 text-amber-950'
        : 'border-emerald-300 bg-emerald-50 text-emerald-950';

  const confidencePercentNumeric = Math.round(riskSnapshot.confidenceScoreNumeric * 100);

  return (
    <aside
      role="status"
      aria-live="polite"
      className={`rounded-xl border px-4 py-3 shadow-sm ${containerStyleLiteral}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider">
          {riskSnapshot.riskTierLiteral === 'LOW' ? (
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {riskLabels.badgePrefixLiteral}: {tierLabelLiteral}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-900 ring-1 ring-slate-900/10">
          <BrainCircuit className="h-3.5 w-3.5 text-navy-900" aria-hidden="true" />
          <span>
            {riskSnapshot.providerLabelLiteral} · {riskSnapshot.modelIdentifierLiteral} (
            {confidencePercentNumeric}%)
          </span>
        </span>
      </div>

      <p className="mt-1.5 text-xs font-medium leading-relaxed">
        {riskSnapshot.summaryObservationLiteral}
      </p>
    </aside>
  );
};
