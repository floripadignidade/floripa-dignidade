/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/dashboards/i18n/schemas/RoleDashboards.i18n.schema.ts
 * @section Role Dashboards Contracts - Linguistic Integrity Schema (SSOT)
 * @description Contrato Zod inmutable para validar los diccionarios trilingües de los
 * paneles especializados por rol (`/perfil`, `/gestion`, `/administracion`, `/auditoria`).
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

const DashboardTierTextSchema = z
  .object({
    badgeLabelLiteral: createLiteralSchema('Etiqueta de insignia institucional del panel.'),
    headlineTitleLiteral: createLiteralSchema('Título principal del panel especializado.'),
    subtitleDescriptionLiteral: createLiteralSchema('Descripción operativa del panel.'),
    primaryActionLabelLiteral: createLiteralSchema('Etiqueta del enlace principal.'),
    secondaryActionLabelLiteral: createLiteralSchema('Etiqueta del enlace secundario.'),
    seoTitleLiteral: createLiteralSchema('Título de metadatos de página.'),
    seoDescriptionLiteral: createLiteralSchema('Descripción de metadatos de página.'),
  })
  .readonly();

/**
 * Contrato maestro inmutable para los paneles por rol (`dashboards.json`).
 */
export const RoleDashboardsI18nSchema = z
  .object({
    common: z
      .object({
        activeIdentityLabelLiteral: createLiteralSchema('Etiqueta de identidad pública activa.'),
        assignedRoleLabelLiteral: createLiteralSchema('Etiqueta de rol asignado.'),
        trustScoreLabelLiteral: createLiteralSchema('Etiqueta de puntaje de confianza.'),
        remainingTimeLabelLiteral: createLiteralSchema('Etiqueta de vigencia de sesión.'),
        hoursUnitLiteral: createLiteralSchema('Sufijo abreviado de horas.'),
        daysUnitLiteral: createLiteralSchema('Sufijo abreviado de días.'),
        minutesUnitLiteral: createLiteralSchema('Sufijo abreviado de minutos.'),
        logoutButtonLabelLiteral: createLiteralSchema('Etiqueta del botón cerrar sesión.'),
        logoutProcessingLabelLiteral: createLiteralSchema('Estado de carga al cerrar sesión.'),
        logoutAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA de cierre de sesión.'),
        observatoryShortcutLabelLiteral: createLiteralSchema('Enlace rápido al Observatorio.'),
        correlationTraceLabelLiteral: createLiteralSchema('Etiqueta de traza forense.'),
      })
      .readonly(),
    tiers: z
      .object({
        citizenProfile: DashboardTierTextSchema,
        organizationManagement: DashboardTierTextSchema,
        platformAdministration: DashboardTierTextSchema,
        infrastructureAudit: DashboardTierTextSchema,
      })
      .readonly(),
  })
  .readonly();

export type IRoleDashboardsI18n = z.infer<typeof RoleDashboardsI18nSchema>;
export type TRoleDashboardTierKeyLiteral = keyof IRoleDashboardsI18n['tiers'];
