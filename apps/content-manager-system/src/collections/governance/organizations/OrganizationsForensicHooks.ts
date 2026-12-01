/**
 * @file apps/content-manager-system/src/collections/governance/organizations/OrganizationsForensicHooks.ts
 * @section CMS Governance - Organizations Forensic Hooks (Atom)
 * @description Encapsula la observabilidad y trazabilidad forense de mutaciones sobre
 * organizaciones institucionales en Payload CMS. Emite señales telemétricas inmutables
 * conformes a `TelemetrySignalSchema` preservando la privacidad LGPD mediante IDs opacos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { CollectionConfig } from 'payload';

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const COLLECTION_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'ORGANIZATIONS_GOVERNANCE_COLLECTION',
);

const ORGANIZATION_CREATED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('ORGANIZATION_CREATE');

const ORGANIZATION_UPDATED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('ORGANIZATION_UPDATE');

const ORGANIZATION_DELETED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('ORGANIZATION_DELETED');

const resolveOperatorIdentifierLiteral = (rawUserSnapshot: unknown): string => {
  if (
    typeof rawUserSnapshot === 'object' &&
    rawUserSnapshot !== null &&
    'id' in rawUserSnapshot &&
    rawUserSnapshot.id !== undefined &&
    rawUserSnapshot.id !== null
  ) {
    return String(rawUserSnapshot.id);
  }

  return 'SYSTEM_BOOTSTRAP';
};

const resolveSafeTextFieldLiteral = (rawFieldCandidate: unknown): string => {
  if (typeof rawFieldCandidate === 'string' && rawFieldCandidate.trim().length > 0) {
    return rawFieldCandidate.trim();
  }

  return 'UNKNOWN';
};

const emitOrganizationLifecycleSignalAction = (
  severityLevelLiteral: 'INFO' | 'WARNING',
  operationCodeLiteral: OperationCode,
  correlationIdentifier: CorrelationIdentifier,
  messageContentLiteral: string,
  semanticIntentTag: string,
  contextMetadataSnapshot: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral,
    moduleIdentifierLiteral: COLLECTION_MODULE_IDENTIFIER,
    operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral,
    semanticIntentTag,
    contextMetadataSnapshot: Object.freeze({ ...contextMetadataSnapshot }),
  });
};

/**
 * @name ORGANIZATIONS_FORENSIC_HOOKS
 * @description Hooks inmutables de ciclo de vida para auditar cambios de gobernanza multi-tenant.
 */
export const ORGANIZATIONS_FORENSIC_HOOKS: NonNullable<CollectionConfig['hooks']> = Object.freeze({
  afterChange: [
    (hookContextSnapshot) => {
      const { doc, operation, req } = hookContextSnapshot;
      const organizationNameLiteral = resolveSafeTextFieldLiteral(doc['institutionalNameLiteral']);
      const operationalStatusLiteral = resolveSafeTextFieldLiteral(doc['operationalStatusLiteral']);
      const institutionalSlugLiteral = resolveSafeTextFieldLiteral(doc['institutionalSlugLiteral']);
      const organizationDocumentIdentifier =
        doc['id'] !== undefined && doc['id'] !== null ? String(doc['id']) : 'UNKNOWN';
      const correlationIdentifier = ResolveCorrelationIdentifier(
        req.headers?.get?.('x-floripa-correlation-id') ?? undefined,
      );

      emitOrganizationLifecycleSignalAction(
        'INFO',
        operation === 'create'
          ? ORGANIZATION_CREATED_OPERATION_CODE
          : ORGANIZATION_UPDATED_OPERATION_CODE,
        correlationIdentifier,
        `Evento institucional processado (${operation}): ${organizationNameLiteral} [${operationalStatusLiteral}]`,
        'CMS_ORGANIZATION_MUTATION',
        {
          organizationDocumentIdentifier,
          institutionalSlugLiteral,
          operationalStatusLiteral,
          operatorUserIdentifierLiteral: resolveOperatorIdentifierLiteral(req.user),
        },
      );
    },
  ],
  afterDelete: [
    (hookContextSnapshot) => {
      const { doc, id, req } = hookContextSnapshot;
      const organizationNameLiteral = resolveSafeTextFieldLiteral(doc['institutionalNameLiteral']);
      const institutionalSlugLiteral = resolveSafeTextFieldLiteral(doc['institutionalSlugLiteral']);
      const correlationIdentifier = ResolveCorrelationIdentifier(
        req.headers?.get?.('x-floripa-correlation-id') ?? undefined,
      );

      emitOrganizationLifecycleSignalAction(
        'WARNING',
        ORGANIZATION_DELETED_OPERATION_CODE,
        correlationIdentifier,
        `Organização removida do ecossistema: ${organizationNameLiteral}`,
        'CMS_ORGANIZATION_DELETED',
        {
          deletedDocumentIdentifier: String(id),
          institutionalSlugLiteral,
          operatorUserIdentifierLiteral: resolveOperatorIdentifierLiteral(req.user),
        },
      );
    },
  ],
});
