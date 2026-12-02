/**
 * @file libs/tools/src/lib/infrastructure-auditor/atoms/RenderCloudInfrastructureAuditMatrix.ts
 * @section Infrastructure Auditor - ANSI Console Matrix Renderer (Atom)
 * @description Átomo de presentación CLI encargado de renderizar en consola (`console.warn`)
 * la matriz tabulada ANSI y el resumen de métricas para la auditoría de secretos cloud.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0027.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type {
  ICloudInfrastructureAuditReport,
  IIndividualProviderAuditSnapshot,
  TProbeExecutionStatus,
} from '../schemas/CloudInfrastructureAuditReport.schema';

const ANSI_RESET = '\x1b[0m';
const ANSI_BOLD = '\x1b[1m';
const ANSI_GREEN = '\x1b[32m';
const ANSI_YELLOW = '\x1b[33m';
const ANSI_RED = '\x1b[31m';
const ANSI_CYAN = '\x1b[36m';
const ANSI_MAGENTA = '\x1b[35m';
const ANSI_GRAY = '\x1b[90m';

const STATUS_COLOR_MAPPING: Readonly<Record<TProbeExecutionStatus, string>> = Object.freeze({
  NOMINAL_OPERATIONAL: ANSI_GREEN,
  DEGRADED_LATENCY: ANSI_YELLOW,
  AUTHENTICATION_REJECTED: ANSI_RED,
  UNREACHABLE_FAILURE: ANSI_RED,
  UNCONFIGURED_CREDENTIALS: ANSI_MAGENTA,
});

const renderAuditRowsAction = (
  providersAuditCollection: readonly IIndividualProviderAuditSnapshot[],
): void => {
  for (const probeSnapshot of providersAuditCollection) {
    const statusColorLiteral = STATUS_COLOR_MAPPING[probeSnapshot.probeStatusLiteral] ?? ANSI_RESET;
    const providerLiteral = probeSnapshot.providerIdentifier.padEnd(40, ' ');
    const statusLiteral = `${statusColorLiteral}${probeSnapshot.probeStatusLiteral.padEnd(27, ' ')}${ANSI_RESET}`;
    const latencyLiteral = `${probeSnapshot.executionLatencyInMillisecondsQuantity}ms`.padEnd(
      10,
      ' ',
    );
    const descriptionLiteral =
      probeSnapshot.statusDescriptionLiteral.length > 58
        ? `${probeSnapshot.statusDescriptionLiteral.substring(0, 55)}...`
        : probeSnapshot.statusDescriptionLiteral.padEnd(58, ' ');

    console.warn(
      `${ANSI_GRAY}│${ANSI_RESET} ${providerLiteral} ${ANSI_GRAY}│${ANSI_RESET} ${statusLiteral} ${ANSI_GRAY}│${ANSI_RESET} ${latencyLiteral} ${ANSI_GRAY}│${ANSI_RESET} ${descriptionLiteral} ${ANSI_GRAY}│${ANSI_RESET}`,
    );
  }
};

/**
 * Imprime la matriz ANSI tabulada y métricas resumen de la auditoría cloud.
 */
export const RenderCloudInfrastructureAuditMatrix = (
  auditReportSnapshot: ICloudInfrastructureAuditReport,
): void => {
  console.warn(
    `\n${ANSI_BOLD}${ANSI_CYAN}--- [FLORIPA DIGNIDADE]: MATRIZ DE CONECTIVIDAD E INFRAESTRUCTURA CLOUD ---${ANSI_RESET}\n`,
  );
  console.warn(
    `${ANSI_GRAY}┌──────────────────────────────────────────┬─────────────────────────────┬────────────┬────────────────────────────────────────────────────────────┐${ANSI_RESET}`,
  );
  console.warn(
    `${ANSI_GRAY}│${ANSI_RESET} ${ANSI_BOLD}PROVEEDOR EVALUADO${ANSI_RESET}                     ${ANSI_GRAY}│${ANSI_RESET} ${ANSI_BOLD}ESTADO TÉCNICO${ANSI_RESET}              ${ANSI_GRAY}│${ANSI_RESET} ${ANSI_BOLD}LATENCIA${ANSI_RESET}   ${ANSI_GRAY}│${ANSI_RESET} ${ANSI_BOLD}DIAGNÓSTICO SRE${ANSI_RESET}                                             ${ANSI_GRAY}│${ANSI_RESET}`,
  );
  console.warn(
    `${ANSI_GRAY}├──────────────────────────────────────────┼─────────────────────────────┼────────────┼────────────────────────────────────────────────────────────┤${ANSI_RESET}`,
  );

  renderAuditRowsAction(auditReportSnapshot.providersAuditCollection);

  console.warn(
    `${ANSI_GRAY}└──────────────────────────────────────────┴─────────────────────────────┴────────────┴────────────────────────────────────────────────────────────┘${ANSI_RESET}\n`,
  );
  console.warn(
    `${ANSI_BOLD}Duración Total de Sondas:${ANSI_RESET} ${auditReportSnapshot.executionDurationInMillisecondsQuantity}ms`,
  );
  console.warn(
    `${ANSI_BOLD}Proveedores Evaluados:${ANSI_RESET}    ${auditReportSnapshot.totalTestedProvidersQuantity}`,
  );
  console.warn(
    `${ANSI_BOLD}Servicios Nominales:${ANSI_RESET}      ${ANSI_GREEN}${auditReportSnapshot.healthyProvidersCountQuantity}${ANSI_RESET}`,
  );
  console.warn(
    `${ANSI_BOLD}Servicios Comprometidos:${ANSI_RESET}  ${auditReportSnapshot.compromisedProvidersCountQuantity > 0 ? ANSI_RED : ANSI_GREEN}${auditReportSnapshot.compromisedProvidersCountQuantity}${ANSI_RESET}`,
  );
  console.warn(
    `${ANSI_BOLD}Reporte Persistido en:${ANSI_RESET}    ${ANSI_CYAN}reports/infrastructure/infrastructure-secrets-audit-report.json${ANSI_RESET}\n`,
  );
};
