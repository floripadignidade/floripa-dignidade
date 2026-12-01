/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/PrioritizeAndPackWithinBudget.ts
 * @section Context Snapshot Engine - Token Budget Packer (Atom)
 * @description Empaqueta código completo (Capa 3) y esqueletos AST priorizados por
 * jerarquía arquitectónica (Capa 2) respetando `maximumTokenBudgetQuantity`. Cuando un
 * archivo `.ts`/`.tsx` de foco excede el presupuesto restante, aplica degradación elegante
 * hacia su esqueleto AST para preservar contratos y firmas visibles.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Performance).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Eficiencia y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { APPROXIMATE_CHARACTERS_PER_TOKEN_QUANTITY } from '../constants/SnapshotIgnoreCatalog';
import type { IAstExtractedFileSkeleton } from '../schemas/ContextSnapshot.schema';
import { ExtractTypeScriptAstSkeleton } from './ExtractTypeScriptAstSkeleton';

/**
 * @interface IFullSourceCandidate
 * @description Candidato de código fuente completo elegible para Capa 3.
 */
export interface IFullSourceCandidate {
  readonly relativePathLiteral: string;
  readonly workspaceIdentifierLiteral: string;
  readonly contentLiteral: string;
  readonly estimatedTokensQuantity: number;
}

/**
 * @interface IBudgetPackingInput
 * @description Contrato inmutable de entrada para el empaquetador de presupuesto de tokens.
 */
export interface IBudgetPackingInput {
  readonly maximumTokenBudgetQuantity: number;
  readonly fixedHeaderTokensQuantity: number;
  readonly fullSourceCandidatesCollection: readonly IFullSourceCandidate[];
  readonly skeletonCandidatesCollection: readonly IAstExtractedFileSkeleton[];
}

/**
 * @interface IBudgetPackingResult
 * @description Resultado sellado con artefactos empaquetados, omitidos y desglose por capa.
 */
export interface IBudgetPackingResult {
  readonly packedFullSourcesCollection: readonly IFullSourceCandidate[];
  readonly packedSkeletonsCollection: readonly IAstExtractedFileSkeleton[];
  readonly omittedPathsCollection: readonly string[];
  readonly layerTwoSkeletonTokensQuantity: number;
  readonly layerThreeFullSourceTokensQuantity: number;
  readonly wasBudgetTruncatedBoolean: boolean;
}

const resolveSkeletonPriorityTierNumeric = (
  skeletonSnapshot: IAstExtractedFileSkeleton,
): number => {
  const pathLiteral = skeletonSnapshot.relativePathLiteral;
  const isCriticalContractOrSchemaBoolean =
    pathLiteral.startsWith('libs/contracts/') ||
    pathLiteral.endsWith('.schema.ts') ||
    pathLiteral.startsWith('database/');

  if (isCriticalContractOrSchemaBoolean) {
    return 0;
  }

  if (pathLiteral.startsWith('libs/core/') || pathLiteral.startsWith('libs/shared/')) {
    return 1;
  }

  if (pathLiteral.startsWith('libs/engines/') || pathLiteral.startsWith('libs/modules/')) {
    return 2;
  }

  return 3;
};

const sortSkeletonsByArchitecturalPriority = (
  skeletonCandidatesCollection: readonly IAstExtractedFileSkeleton[],
): readonly IAstExtractedFileSkeleton[] =>
  [...skeletonCandidatesCollection].sort((firstSkeleton, secondSkeleton) => {
    const tierDifferenceNumeric =
      resolveSkeletonPriorityTierNumeric(firstSkeleton) -
      resolveSkeletonPriorityTierNumeric(secondSkeleton);

    return tierDifferenceNumeric !== 0
      ? tierDifferenceNumeric
      : firstSkeleton.relativePathLiteral.localeCompare(secondSkeleton.relativePathLiteral);
  });

const tryDegradeFullSourceToAstSkeleton = (
  fullSourceItem: IFullSourceCandidate,
  remainingBudgetQuantity: number,
): IAstExtractedFileSkeleton | null => {
  const isTypeScriptFileBoolean =
    fullSourceItem.relativePathLiteral.endsWith('.ts') ||
    fullSourceItem.relativePathLiteral.endsWith('.tsx');

  if (!isTypeScriptFileBoolean) {
    return null;
  }

  const degradedSkeleton = ExtractTypeScriptAstSkeleton(
    fullSourceItem.relativePathLiteral,
    fullSourceItem.workspaceIdentifierLiteral,
    fullSourceItem.contentLiteral,
  );

  return degradedSkeleton.estimatedTokensQuantity <= remainingBudgetQuantity
    ? degradedSkeleton
    : null;
};

/**
 * Estima la cantidad aproximada de tokens BPE de una cadena de texto.
 *
 * @param textLiteral - Contenido textual a medir.
 * @returns {number} Conteo estimado entero mayor o igual a 1.
 */
export const EstimateTokenCountQuantity = (textLiteral: string): number =>
  Math.max(1, Math.ceil(textLiteral.length / APPROXIMATE_CHARACTERS_PER_TOKEN_QUANTITY));

/**
 * Empaqueta archivos de foco (Capa 3) y esqueletos AST priorizados (Capa 2) dentro del
 * presupuesto máximo de tokens, degradando a esqueleto los archivos TS/TSX que desborden.
 *
 * @param inputSnapshot - Presupuesto disponible, tokens fijos y colecciones candidatas.
 * @returns {IBudgetPackingResult} Resultado sellado e inmutable para renderizado.
 */
export const PrioritizeAndPackWithinBudget = (
  inputSnapshot: IBudgetPackingInput,
): IBudgetPackingResult => {
  let remainingBudgetQuantity = Math.max(
    0,
    inputSnapshot.maximumTokenBudgetQuantity - inputSnapshot.fixedHeaderTokensQuantity,
  );

  const packedFullSourcesCollection: IFullSourceCandidate[] = [];
  const packedSkeletonsCollection: IAstExtractedFileSkeleton[] = [];
  const omittedPathsCollection: string[] = [];
  let layerThreeFullSourceTokensQuantity = 0;
  let layerTwoSkeletonTokensQuantity = 0;

  for (const fullSourceItem of inputSnapshot.fullSourceCandidatesCollection) {
    if (fullSourceItem.estimatedTokensQuantity <= remainingBudgetQuantity) {
      packedFullSourcesCollection.push(Object.freeze({ ...fullSourceItem }));
      remainingBudgetQuantity -= fullSourceItem.estimatedTokensQuantity;
      layerThreeFullSourceTokensQuantity += fullSourceItem.estimatedTokensQuantity;
      continue;
    }

    const degradedSkeleton = tryDegradeFullSourceToAstSkeleton(
      fullSourceItem,
      remainingBudgetQuantity,
    );
    if (degradedSkeleton !== null) {
      packedSkeletonsCollection.push(degradedSkeleton);
      remainingBudgetQuantity -= degradedSkeleton.estimatedTokensQuantity;
      layerTwoSkeletonTokensQuantity += degradedSkeleton.estimatedTokensQuantity;
    } else {
      omittedPathsCollection.push(fullSourceItem.relativePathLiteral);
    }
  }

  const prioritizedSkeletonsCollection = sortSkeletonsByArchitecturalPriority(
    inputSnapshot.skeletonCandidatesCollection,
  );

  for (const skeletonItem of prioritizedSkeletonsCollection) {
    if (skeletonItem.estimatedTokensQuantity <= remainingBudgetQuantity) {
      packedSkeletonsCollection.push(skeletonItem);
      remainingBudgetQuantity -= skeletonItem.estimatedTokensQuantity;
      layerTwoSkeletonTokensQuantity += skeletonItem.estimatedTokensQuantity;
    } else {
      omittedPathsCollection.push(skeletonItem.relativePathLiteral);
    }
  }

  return Object.freeze({
    packedFullSourcesCollection: Object.freeze(packedFullSourcesCollection),
    packedSkeletonsCollection: Object.freeze(packedSkeletonsCollection),
    omittedPathsCollection: Object.freeze(omittedPathsCollection),
    layerTwoSkeletonTokensQuantity,
    layerThreeFullSourceTokensQuantity,
    wasBudgetTruncatedBoolean: omittedPathsCollection.length > 0,
  });
};
