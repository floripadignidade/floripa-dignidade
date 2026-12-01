/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/i18n/ObservatoryI18n.schema.ts
 * @section Observatory Contracts - Linguistic Integrity Schema (SSOT)
 * @description Contrato Zod inmutable para validar los diccionarios localizados del
 * Observatorio de Gastos Públicos (`FOLDER_PER_LOCALE`), cubriendo cabecera, métricas,
 * columnas, insignias de riesgo, exportación CSV y metadatos SEO.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const createLiteralSchema = (descriptionLiteral: string) =>
  z.string().trim().min(1).describe(descriptionLiteral);

/**
 * Contrato maestro inmutable para diccionarios del Observatorio (`observatory.json`).
 */
export const ObservatoryI18nSchema = z
  .object({
    hero: z
      .object({
        headlineTitleLiteral: createLiteralSchema('Título principal del Observatorio.'),
        subtitleDescriptionLiteral: createLiteralSchema('Descripción ejecutiva del Observatorio.'),
        exportButtonLabelLiteral: createLiteralSchema('Etiqueta del botón de exportación CSV.'),
      })
      .readonly(),
    metrics: z
      .object({
        dashboardAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA de la grilla de métricas.'),
        totalVolumeLabelLiteral: createLiteralSchema('Etiqueta de volumen fiscalizado.'),
        territorialCoverageLabelLiteral: createLiteralSchema('Etiqueta de cobertura territorial.'),
        territorialCoverageTemplateLiteral: createLiteralSchema('Plantilla con {count}.'),
        algorithmHealthLabelLiteral: createLiteralSchema('Etiqueta de conformidad fiscal.'),
        algorithmHealthSubtitleLiteral: createLiteralSchema('Subtítulo de estado de auditoría.'),
      })
      .readonly(),
    table: z
      .object({
        tableAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA de la tabla presupuestaria.'),
        columnOrganizationLiteral: createLiteralSchema('Encabezado columna organización.'),
        columnDocumentLiteral: createLiteralSchema('Encabezado columna documento LGPD.'),
        columnCategoryLiteral: createLiteralSchema('Encabezado columna categoría.'),
        columnValueLiteral: createLiteralSchema('Encabezado columna monto asignado.'),
        columnAuditStatusLiteral: createLiteralSchema('Encabezado columna riesgo.'),
        footerCaptionLiteral: createLiteralSchema('Pie informativo de fuente oficial.'),
        unavailableDateLiteral: createLiteralSchema('Respaldo localizado para fecha ausente.'),
        maskedDocumentAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA documento enmascarado.'),
        badgeNominalLiteral: createLiteralSchema('Etiqueta insignia estado nominal.'),
        badgeAuditRequiredLiteral: createLiteralSchema('Etiqueta insignia revisión recomendada.'),
        csvColumns: z
          .object({
            organization: createLiteralSchema('Columna CSV organización.'),
            document: createLiteralSchema('Columna CSV documento anonimizado.'),
            category: createLiteralSchema('Columna CSV categoría.'),
            territory: createLiteralSchema('Columna CSV territorio.'),
            amountBrl: createLiteralSchema('Columna CSV monto BRL.'),
            anomalyScore: createLiteralSchema('Columna CSV índice de anomalía.'),
            referencePeriod: createLiteralSchema('Columna CSV período de referencia.'),
          })
          .readonly(),
      })
      .readonly(),
    metadata: z
      .object({
        pageTitleLiteral: createLiteralSchema('Título SEO de la página del Observatorio.'),
        pageDescriptionLiteral: createLiteralSchema('Descripción SEO localizada.'),
      })
      .readonly(),
  })
  .readonly();

export type IObservatoryI18n = z.infer<typeof ObservatoryI18nSchema>;
