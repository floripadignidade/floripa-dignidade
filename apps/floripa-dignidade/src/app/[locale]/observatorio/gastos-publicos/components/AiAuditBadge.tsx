/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/AiAuditBadge.tsx
 * @section Observatory UI - Risk Analysis Status Badge (Atom)
 * @description Insignia semántica WCAG 2.2 AAA que exhibe el veredicto localizado de
 * auditoría algorítmica de riesgo para cada partida pública.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { AlertTriangle, ShieldCheck } from 'lucide-react';

interface IAiAuditBadgeProperties {
  readonly anomalyScoreNumeric: number;
  readonly nominalLabelLiteral: string;
  readonly auditRequiredLabelLiteral: string;
}

/**
 * Insignia de estado de riesgo algorítmico (`< 0.3` nominal vs revisión recomendada).
 */
export const AiAuditBadge = ({
  anomalyScoreNumeric,
  nominalLabelLiteral,
  auditRequiredLabelLiteral,
}: IAiAuditBadgeProperties) => {
  const isHealthyRecordBoolean = anomalyScoreNumeric < 0.3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
        isHealthyRecordBoolean
          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'
          : 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
      }`}
    >
      {isHealthyRecordBoolean ? (
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      )}
      {isHealthyRecordBoolean ? nominalLabelLiteral : auditRequiredLabelLiteral}
    </span>
  );
};
