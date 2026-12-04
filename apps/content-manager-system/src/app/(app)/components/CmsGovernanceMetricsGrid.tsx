/**
 * @file apps/content-manager-system/src/app/(app)/components/CmsGovernanceMetricsGrid.tsx
 * @section CMS UI Molecule - Real-Time Governance Metrics Grid
 * @description Despliega las tarjetas accesibles (WCAG 2.2 AAA) con los recuentos reales
 * de entidades gestionadas (`organizations`), identidades/operadores (`citizen-users`) y
 * volumen de evidencias en bóveda S3 (`media-vault`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Building2, FileImage, Users } from 'lucide-react';
import React from 'react';

import type { ICmsGovernanceMetricsSnapshot } from '../../../infrastructure/telemetry/schemas/CmsTelemetryViewer.schema';

interface ICmsGovernanceMetricsGridProperties {
  readonly metricsSnapshot: ICmsGovernanceMetricsSnapshot;
}

const formatCountLiteral = (countQuantity: number): string =>
  new Intl.NumberFormat('pt-BR').format(countQuantity);

/**
 * Renderiza las tarjetas de métricas agregadas del CMS en tiempo real.
 *
 * @param propertiesSnapshot - Snapshot inmutable de métricas de colecciones Payload.
 * @returns {React.ReactElement} Grilla accesible de métricas institucionales.
 */
export const CmsGovernanceMetricsGrid: React.FC<ICmsGovernanceMetricsGridProperties> = ({
  metricsSnapshot,
}) => (
  <section className="cms-metrics-section" aria-labelledby="cms-governance-metrics-heading">
    <div className="cms-section-header-row">
      <h2 id="cms-governance-metrics-heading" className="cms-section-heading">
        Métricas de Governança em Tempo Real
      </h2>
      {metricsSnapshot.isPartialFallbackBoolean && (
        <span className="cms-metrics-warning-badge" role="status">
          Leitura parcial ativa
        </span>
      )}
    </div>

    <div className="cms-metrics-grid" role="list">
      <article className="cms-metric-card" role="listitem">
        <div className="cms-metric-icon-box" aria-hidden="true">
          <Building2 size={22} />
        </div>
        <div className="cms-metric-body">
          <p className="cms-metric-label">Entidades Geridas (Organizações)</p>
          <p className="cms-metric-value" aria-live="polite">
            {formatCountLiteral(metricsSnapshot.organizationsCountQuantity)}
          </p>
        </div>
      </article>

      <article className="cms-metric-card" role="listitem">
        <div className="cms-metric-icon-box" aria-hidden="true">
          <Users size={22} />
        </div>
        <div className="cms-metric-body">
          <p className="cms-metric-label">Operadores e Identidades Ativas</p>
          <p className="cms-metric-value" aria-live="polite">
            {formatCountLiteral(metricsSnapshot.citizenUsersCountQuantity)}
          </p>
        </div>
      </article>

      <article className="cms-metric-card" role="listitem">
        <div className="cms-metric-icon-box" aria-hidden="true">
          <FileImage size={22} />
        </div>
        <div className="cms-metric-body">
          <p className="cms-metric-label">Arquivos no Acervo S3 (Media Vault)</p>
          <p className="cms-metric-value" aria-live="polite">
            {formatCountLiteral(metricsSnapshot.mediaVaultCountQuantity)}
          </p>
        </div>
      </article>
    </div>
  </section>
);
