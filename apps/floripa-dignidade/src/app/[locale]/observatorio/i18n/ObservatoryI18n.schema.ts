/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/i18n/ObservatoryI18n.schema.ts
 * @section Observatory Contracts - Linguistic Integrity Schema (SSOT)
 * @description Contrato Zod inmutable para validar los diccionarios localizados del
 * Observatorio de Gastos Públicos (`FOLDER_PER_LOCALE`), cubriendo cabecera, indicador
 * cognitivo en vivo, métricas, filtros multi-criterio, gráficos SVG, columnas,
 * insignias de riesgo, exportación CSV, acceso diferenciado y metadatos SEO.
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
    cognitiveRisk: z
      .object({
        badgePrefixLiteral: createLiteralSchema('Prefijo del indicador auditado por IA.'),
        lowRiskLabelLiteral: createLiteralSchema('Etiqueta para riesgo fiscal bajo.'),
        moderateRiskLabelLiteral: createLiteralSchema('Etiqueta para riesgo fiscal moderado.'),
        elevatedRiskLabelLiteral: createLiteralSchema('Etiqueta para riesgo fiscal elevado.'),
        fallbackSummaryLiteral: createLiteralSchema('Resumen determinista de respaldo sin red.'),
      })
      .readonly(),
    restrictedAccess: z
      .object({
        badgeLabelLiteral: createLiteralSchema('Insignia de exportación restringida.'),
        headlineTitleLiteral: createLiteralSchema('Título del aviso de desglose restringido.'),
        descriptionLiteral: createLiteralSchema('Explicación amigable de acceso diferenciado.'),
        actionLabelLiteral: createLiteralSchema('Etiqueta de enlace hacia perfil/acceso.'),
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
    filters: z
      .object({
        sectionAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA del panel de filtros.'),
        searchLabelLiteral: createLiteralSchema('Etiqueta del buscador de partidas.'),
        searchPlaceholderLiteral: createLiteralSchema('Placeholder del buscador.'),
        secretariatLabelLiteral: createLiteralSchema('Etiqueta selector de secretarías.'),
        allSecretariatsLabelLiteral: createLiteralSchema('Opción todas las secretarías.'),
        periodStartLabelLiteral: createLiteralSchema('Etiqueta mes inicial.'),
        periodEndLabelLiteral: createLiteralSchema('Etiqueta mes final.'),
        allPeriodsLabelLiteral: createLiteralSchema('Opción todos los períodos.'),
        resetFiltersLabelLiteral: createLiteralSchema('Botón limpiar filtros.'),
        resultsSummaryTemplateLiteral: createLiteralSchema(
          'Plantilla de conteo {shown} / {total}.',
        ),
        emptyResultsLiteral: createLiteralSchema('Aviso cuando no hay partidas coincidentes.'),
      })
      .readonly(),
    charts: z
      .object({
        sectionAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA de visualizaciones SVG.'),
        barChartTitleLiteral: createLiteralSchema('Título del gráfico de barras por categoría.'),
        barChartDescriptionLiteral: createLiteralSchema(
          'Descripción accesible del gráfico de barras.',
        ),
        barChartCategoryHeaderLiteral: createLiteralSchema('Columna categoría en tabla oculta.'),
        barChartValueHeaderLiteral: createLiteralSchema('Columna valor en tabla oculta.'),
        trendChartTitleLiteral: createLiteralSchema('Título de línea de tendencia temporal.'),
        trendChartDescriptionLiteral: createLiteralSchema('Descripción accesible de tendencia.'),
        trendChartPeriodHeaderLiteral: createLiteralSchema('Columna período en tabla oculta.'),
        trendChartValueHeaderLiteral: createLiteralSchema('Columna valor en tabla oculta.'),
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
