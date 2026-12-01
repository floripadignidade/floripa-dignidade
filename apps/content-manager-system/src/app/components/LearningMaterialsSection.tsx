/**
 * @file apps/content-manager-system/src/app/components/LearningMaterialsSection.tsx
 * @section CMS Component - Learning Materials
 * @description Componente visual encargado de renderizar enlaces de documentación oficial
 * y acceso al portal ciudadano mediante clases CSS puras del CMS (`global.css`) bajo WCAG 2.2 AAA.
 *
 * Protocolo OEDP-V18.1 - High Performance UI & ISO Technical Naming.
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { BookOpen, ExternalLink, Terminal } from 'lucide-react';
import React from 'react';

interface ILearningDictionarySnapshot {
  readonly sectionHeadingLiteral: string;
  readonly documentation: {
    readonly labelLiteral: string;
    readonly descriptionLiteral: string;
    readonly url: string;
  };
  readonly interactive: {
    readonly labelLiteral: string;
    readonly descriptionLiteral: string;
    readonly url: string;
  };
}

interface ILearningMaterialsSectionProperties {
  readonly dictionary: ILearningDictionarySnapshot;
}

interface ICmsResourceLinkProperties {
  readonly hrefLiteral: string;
  readonly labelLiteral: string;
  readonly descriptionLiteral: string;
  readonly iconNode: React.ReactNode;
}

const CmsResourceLink: React.FC<ICmsResourceLinkProperties> = ({
  hrefLiteral,
  labelLiteral,
  descriptionLiteral,
  iconNode,
}) => (
  <a
    href={hrefLiteral}
    target="_blank"
    rel="noopener noreferrer"
    className="cms-learning-link"
    aria-label={`${labelLiteral} - ${descriptionLiteral}`}
  >
    <div className="cms-learning-link-icon" aria-hidden="true">
      {iconNode}
    </div>
    <div className="cms-learning-link-body">
      <span className="cms-learning-link-title">{labelLiteral}</span>
      <span className="cms-learning-link-description">{descriptionLiteral}</span>
    </div>
    <ExternalLink size={14} className="cms-learning-external-icon" aria-hidden="true" />
  </a>
);

/**
 * Renderiza el bloque de recursos de aprendizaje técnico y documentación operativa.
 *
 * @param propertiesSnapshot - Snapshot inmutable conteniendo los literales localizados.
 * @returns {React.ReactElement} Bloque visual de documentación para el CMS.
 */
export const LearningMaterialsSection: React.FC<ILearningMaterialsSectionProperties> = ({
  dictionary,
}): React.ReactElement => (
  <section id="learning-materials" className="cms-learning-card">
    <h2 className="cms-learning-heading">
      <BookOpen className="cms-learning-heading-icon" size={22} aria-hidden="true" />
      <span>{dictionary.sectionHeadingLiteral}</span>
    </h2>

    <div className="cms-learning-list">
      <CmsResourceLink
        hrefLiteral={dictionary.documentation.url}
        labelLiteral={dictionary.documentation.labelLiteral}
        descriptionLiteral={dictionary.documentation.descriptionLiteral}
        iconNode={<BookOpen size={20} aria-hidden="true" />}
      />
      <CmsResourceLink
        hrefLiteral={dictionary.interactive.url}
        labelLiteral={dictionary.interactive.labelLiteral}
        descriptionLiteral={dictionary.interactive.descriptionLiteral}
        iconNode={<Terminal size={20} aria-hidden="true" />}
      />
    </div>
  </section>
);
