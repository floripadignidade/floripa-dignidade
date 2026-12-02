/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/RenderContextSnapshotOutput.ts
 * @section Context Snapshot Engine - Dual Output Renderer (Atom)
 * @description Ensambla la salida textual estructurada por las 4 capas (Capa 0 Cápsula
 * de Hidratación, Capa 1 Topología y Grafo, Capa 2 Esqueletos AST, Capa 3 Foco Completo)
 * en formato Markdown o texto plano (`TEXT`), más los comandos de expansión bajo demanda.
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
    return '(Sin archivos de foco completo solicitados en este modo)\n';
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
    return '(Sin esqueletos AST adicionales en este modo)\n';
  }

  return skeletonsCollection
    .map(
      (skeletonSnapshot) =>
        `--- AST [${skeletonSnapshot.relativePathLiteral}] (${skeletonSnapshot.originalLinesQuantity}L -> ~${skeletonSnapshot.estimatedTokensQuantity} tok | sha:${skeletonSnapshot.contentSha256PrefixLiteral}) ---\n` +
        `${skeletonSnapshot.skeletonCodeLiteral}\n`,
    )
    .join('\n');
};

const renderPlainTextOutputAction = (
  parametersSnapshot: IRenderContextSnapshotParameters,
  objectiveTextLiteral: string,
): string => {
  const omittedHintLiteral =
    parametersSnapshot.omittedPathsCollection.length > 0
      ? `\nARCHIVOS OMITIDOS POR PRESUPUESTO (${parametersSnapshot.omittedPathsCollection.length})\n` +
        parametersSnapshot.omittedPathsCollection
          .slice(0, 30)
          .map((pathLiteral) => `- pnpm context:snapshot --focus=${pathLiteral}`)
          .join('\n')
      : '';

  return [
    'HYDRATION & GRANULAR CONTEXT SNAPSHOT (OEDP-V18.1)',
    '',
    'CAPA 0 - CAPSULA DE HIDRATACION, BITACORA Y SALUD',
    `Modo: ${parametersSnapshot.snapshotModeLiteral} | Formato: ${parametersSnapshot.outputFormatLiteral}`,
    `Git: ${parametersSnapshot.gitBranchLiteral} @ ${parametersSnapshot.gitCommitShaLiteral} (Cambios activos: ${parametersSnapshot.dirtyFilesCollection.length})`,
    `Objetivo Declarado: ${objectiveTextLiteral}`,
    `Presupuesto de Tokens: ~${parametersSnapshot.totalEstimatedTokensQuantity} / ${parametersSnapshot.maximumTokenBudgetQuantity}`,
    '',
    'ULTIMAS SESIONES DE BITACORA VERBOSA',
    parametersSnapshot.journalCapsuleTextLiteral,
    '',
    'PULSO EJECUTIVO DE REPORTES (reports/)',
    parametersSnapshot.executiveReportsSummaryLiteral,
    '',
    'CAPA 1 - TOPOLOGIA Y GRAFO NX',
    parametersSnapshot.topologyAndGraphTextLiteral,
    '',
    'CAPA 2 - ESQUELETO AST SEMANTICO (CUERPOS ELIDIDOS)',
    renderSkeletonsSectionLiteral(parametersSnapshot.skeletonsCollection),
    '',
    'CAPA 3 - FOCO QUIRURGICO (CODIGO FUENTE COMPLETO)',
    renderFullSourcesSectionLiteral(parametersSnapshot.fullSourcesCollection),
    omittedHintLiteral,
    '',
    'PROTOCOLO DE EXPANSION BAJO DEMANDA PARA LA IA',
    'Solicita el codigo integro de cualquier archivo elidido en Capa 2 con: pnpm context:snapshot --focus=<ruta-relativa>',
  ].join('\n');
};

/**
 * Renderiza el payload final del snapshot en Markdown o texto plano (`TEXT`).
 *
 * @param parametersSnapshot - Secciones consolidadas y métricas del snapshot.
 * @returns {string} Salida serializada lista para consumo humano o IA.
 */
export const RenderContextSnapshotOutput = (
  parametersSnapshot: IRenderContextSnapshotParameters,
): string => {
  const objectiveTextLiteral =
    parametersSnapshot.sessionObjectiveLiteral ?? 'Hidratación general / continuidad de sesión';

  if (parametersSnapshot.outputFormatLiteral === 'TEXT') {
    return renderPlainTextOutputAction(parametersSnapshot, objectiveTextLiteral);
  }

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
    `- **Objetivo Declarado:** ${objectiveTextLiteral}`,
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
