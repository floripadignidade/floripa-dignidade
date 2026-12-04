'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/atoms/SearchResultHighlightText.tsx
 * @section UI Foundry - Search Match Highlighter (Atom)
 * @description Resalta coincidencias de términos de búsqueda de forma segura (sin `dangerouslySetInnerHTML`)
 * preservando contraste WCAG 2.2 AAA (`#002244` sobre fondo ámbar suave).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React from 'react';

interface ISearchResultHighlightTextProperties {
  readonly textLiteral: string;
  readonly queryLiteral: string;
}

const escapeRegExpPatternLiteral = (rawSegmentLiteral: string): string =>
  rawSegmentLiteral.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Resalta subcadenas coincidentes con los términos ingresados en el buscador.
 *
 * @param propertiesSnapshot - Texto fuente y consulta ciudadana activa.
 * @returns {React.ReactElement} Fragmento textual con nodos `<mark>` accesibles.
 */
export const SearchResultHighlightText: React.FC<ISearchResultHighlightTextProperties> = ({
  textLiteral,
  queryLiteral,
}) => {
  const tokensCollection = queryLiteral
    .trim()
    .split(/\s+/)
    .filter((tokenLiteral) => tokenLiteral.length >= 2)
    .map(escapeRegExpPatternLiteral);

  if (tokensCollection.length === 0) {
    return <>{textLiteral}</>;
  }

  const matcherRegex = new RegExp(`(${tokensCollection.join('|')})`, 'gi');
  const segmentsCollection = textLiteral.split(matcherRegex);
  const exactTokenRegex = new RegExp(`^(?:${tokensCollection.join('|')})$`, 'i');

  return (
    <>
      {segmentsCollection.map((segmentLiteral, segmentIndexNumeric) =>
        exactTokenRegex.test(segmentLiteral) ? (
          <mark
            key={`${segmentIndexNumeric}-${segmentLiteral}`}
            className="rounded bg-amber-200/80 px-0.5 font-semibold text-navy-950"
          >
            {segmentLiteral}
          </mark>
        ) : (
          <React.Fragment key={`${segmentIndexNumeric}-${segmentLiteral}`}>
            {segmentLiteral}
          </React.Fragment>
        ),
      )}
    </>
  );
};
