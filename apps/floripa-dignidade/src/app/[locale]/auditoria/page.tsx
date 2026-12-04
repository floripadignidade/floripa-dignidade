/**
 * @file apps/floripa-dignidade/src/app/[locale]/auditoria/page.tsx
 * @section Role Dashboards - SRE Infrastructure Audit Page (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`)
 * @description Vista autenticada exclusiva para auditores administrativos de infraestructura.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security Hardening).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179, ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  SupportedLocaleSchema,
} from '@floripa-dignidade/contracts';
import {
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidatePortalRoleAccess } from '../_shared/access/ValidatePortalRoleAccess';
import { RoleDashboardShell } from '../_shared/dashboards/components/RoleDashboardShell';
import { BuildRoleDashboardMetadata } from '../_shared/dashboards/logic/BuildRoleDashboardMetadata';
import { LoadRoleDashboardsDictionary } from '../_shared/dashboards/logic/LoadRoleDashboardsDictionary';

export const dynamic = 'force-dynamic';

interface IRolePageProperties {
  readonly params: Promise<{ readonly locale: string }>;
}

const PAGE_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('INFRASTRUCTURE_AUDIT_DASHBOARD_PAGE');
const RENDER_OPERATION_CODE = OperationCodeSchema.parse('RENDER_INFRASTRUCTURE_AUDIT_DASHBOARD');

export const generateMetadata = async ({ params }: IRolePageProperties): Promise<Metadata> => {
  const { locale: rawLocaleLiteral } = await params;
  return await BuildRoleDashboardMetadata(rawLocaleLiteral, 'infrastructureAudit');
};

export default async function InfrastructureAuditDashboardPage({
  params,
}: IRolePageProperties): Promise<React.JSX.Element> {
  const { locale: rawLocaleLiteral } = await params;
  const localeValidationResult = SupportedLocaleSchema.safeParse(rawLocaleLiteral);

  if (!localeValidationResult.success) {
    notFound();
  }

  const validatedLocaleIdentifier = localeValidationResult.data;
  const correlationIdentifier = ResolveCorrelationIdentifier();

  const accessContext = await ValidatePortalRoleAccess({
    targetLocaleIdentifier: validatedLocaleIdentifier,
    protectedRouteLiteral: '/auditoria',
    requiredMinimumRoleLiteral:
      IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
    correlationIdentifier,
  });

  return await TraceExecutionTime(
    PAGE_MODULE_IDENTIFIER,
    RENDER_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<React.JSX.Element> => {
      const dictionarySnapshot = await LoadRoleDashboardsDictionary(validatedLocaleIdentifier);

      return (
        <RoleDashboardShell
          localeIdentifier={validatedLocaleIdentifier}
          accessContext={accessContext}
          dictionarySnapshot={dictionarySnapshot}
          tierKeyLiteral="infrastructureAudit"
          primaryRouteSubpathLiteral="/observatorio/gastos-publicos"
          secondaryRouteSubpathLiteral="/transparencia"
        />
      );
    },
  );
}
