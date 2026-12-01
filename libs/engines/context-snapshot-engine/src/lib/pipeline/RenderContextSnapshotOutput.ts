/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/RenderContextSnapshotOutput.ts
 * @section Context Snapshot Engine - Dual Output Renderer (Atom)
 * @description Ensambla la salida textual estructurada por las 4 capas (Capa 0 Cápsula
 * de Hidratación, Capa 1 Topología y Grafo, Capa 2 Esqueletos AST, Capa 3 Foco Completo)
 * más los comandos de expansión bajo demanda para hilos de IA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type {
  IAstExtractedFileSkeleton,
  TContextSnapshotMode,
  TContextSnapshotOutputFormat,
} from '../schemas/ContextSnapshot.schema';
import type { IFullSourceCandidate } from './PrioritizeAndPackWithinBudget';

export interface IRenderContextSnapshotParameters {
  readonly outputFormatLiteral: TContextSnapshotOutputFormat;
  readonly snapshotModeLiteral: TContextSnapshotMode;
  readonly gitBranchLiteral: string;
  readonly gitCommitShaLiteral: string;
  readonly dirtyFilesCollection: readonly string[];
  readonly sessionObjectiveLiteral?: string;
  readonly journalCapsuleTextLiteral: string;
  readonly executiveReportsSummaryLiteral: string;
  readonly topologyAndGraphTextLiteral: string;
  readonly skeletonsCollection: readonly IAstExtractedFileSkeleton[];
  readonly fullSourcesCollection: readonly IFullSourceCandidate[];
  readonly omittedPathsCollection: readonly string[];
  readonly totalEstimatedTokensQuantity: number;
  readonly maximumTokenBudgetQuantity: number;
}

const renderFullSourcesSectionLiteral = (
  fullSourcesCollection: readonly IFullSourceCandidate[],
): string => {
  if (fullSourcesCollection.length === 0) {
    return '_(Sin archivos de foco completo solicitados en este modo)_\n';
  }

  return fullSourcesCollection
    .map(
      (fileSnapshot) =>
        `==================== INICIO DEL ARCHIVO [${fileSnapshot.relativePathLiteral}] (~${fileSnapshot.estimatedTokensQuantity} tok) ====================\n` +
        `${fileSnapshot.contentLiteral}\n` +
        `==================== FIN DEL ARCHIVO [${fileSnapshot.relativePathLiteral}] ====================\n`,
    )
    .join('\n');
};

const renderSkeletonsSectionLiteral = (
  skeletonsCollection: readonly IAstExtractedFileSkeleton[],
): string => {
  if (skeletonsCollection.length === 0) {
    return '_(Sin esqueletos AST adicionales en este modo)_\n';
  }

  return skeletonsCollection
    .map(
      (skeletonSnapshot) =>
        `--- AST [${skeletonSnapshot.relativePathLiteral}] (${skeletonSnapshot.originalLinesQuantity}L -> ~${skeletonSnapshot.estimatedTokensQuantity} tok | sha:${skeletonSnapshot.contentSha256PrefixLiteral}) ---\n` +
        `${skeletonSnapshot.skeletonCodeLiteral}\n`,
    )
    .join('\n');
};

/**
 * Renderiza el payload final del snapshot en Markdown/Texto para IA o humanos.
 */
export const RenderContextSnapshotOutput = (
  parametersSnapshot: IRenderContextSnapshotParameters,
): string => {
  const objectiveLineLiteral = parametersSnapshot.sessionObjectiveLiteral
    ? `- **Objetivo Declarado:** ${parametersSnapshot.sessionObjectiveLiteral}`
    : '- **Objetivo Declarado:** Hidratación general / continuidad de sesión';

  const omittedHintLiteral =
    parametersSnapshot.omittedPathsCollection.length > 0
      ? `\n### Archivos Omitidos por Presupuesto (${parametersSnapshot.omittedPathsCollection.length})\n` +
        parametersSnapshot.omittedPathsCollection
          .slice(0, 30)
          .map((pathLiteral) => `- \`pnpm context:snapshot --focus=${pathLiteral}\``)
          .join('\n')
      : '';

  return [
    '# HYDRATION & GRANULAR CONTEXT SNAPSHOT (OEDP-V18.1)',
    '',
    '## CAPA 0 — CÁPSULA DE HIDRATACIÓN, BITÁCORA Y SALUD',
    `- **Modo:** \`${parametersSnapshot.snapshotModeLiteral}\` | **Formato:** \`${parametersSnapshot.outputFormatLiteral}\``,
    `- **Git:** \`${parametersSnapshot.gitBranchLiteral}\` @ \`${parametersSnapshot.gitCommitShaLiteral}\` (Cambios activos: ${parametersSnapshot.dirtyFilesCollection.length})`,
    objectiveLineLiteral,
    `- **Presupuesto de Tokens:** ~${parametersSnapshot.totalEstimatedTokensQuantity} / ${parametersSnapshot.maximumTokenBudgetQuantity}`,
    '',
    '### Últimas Sesiones de Bitácora Verbosa',
    parametersSnapshot.journalCapsuleTextLiteral,
    '',
    '### Pulso Ejecutivo de Reportes (`reports/`)',
    parametersSnapshot.executiveReportsSummaryLiteral,
    '',
    '## CAPA 1 — TOPOLOGÍA Y GRAFO NX',
    parametersSnapshot.topologyAndGraphTextLiteral,
    '',
    '## CAPA 2 — ESQUELETO AST SEMÁNTICO (CUERPOS ELIDIDOS)',
    renderSkeletonsSectionLiteral(parametersSnapshot.skeletonsCollection),
    '',
    '## CAPA 3 — FOCO QUIRÚRGICO (CÓDIGO FUENTE COMPLETO)',
    renderFullSourcesSectionLiteral(parametersSnapshot.fullSourcesCollection),
    omittedHintLiteral,
    '',
    '## PROTOCOLO DE EXPANSIÓN BAJO DEMANDA PARA LA IA',
    'Si necesitas el código íntegro de cualquier archivo elidido en Capa 2, solicítalo explícitamente con: `pnpm context:snapshot --focus=<ruta-relativa>`',
  ].join('\n');
};
