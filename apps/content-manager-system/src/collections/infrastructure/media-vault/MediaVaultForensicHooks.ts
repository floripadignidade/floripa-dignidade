/**
 * @file apps/content-manager-system/src/collections/infrastructure/media-vault/MediaVaultForensicHooks.ts
 * @section CMS Infrastructure - Media Vault Forensic Hooks (Atom)
 * @description Encapsula la observabilidad y trazabilidad forense de mutaciones sobre
 * activos multimedia y evidencias registradas en Payload CMS. Emite señales telemétricas
 * inmutables conformes a `TelemetrySignalSchema` ante creación, actualización y eliminación,
 * preservando la confidencialidad del operador sin exponer correos PII en los registros.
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
  'MEDIA_VAULT_INFRASTRUCTURE_COLLECTION',
);

const CLOUD_ASSET_INDEXED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('CLOUD_ASSET_INDEXED');

const CLOUD_ASSET_UPDATED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('CLOUD_ASSET_UPDATED');

const CLOUD_ASSET_DELETED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('CLOUD_ASSET_DELETED');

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

const emitMediaAssetLifecycleSignalAction = (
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
 * @name MEDIA_VAULT_FORENSIC_HOOKS
 * @description Hooks inmutables de ciclo de vida para auditar creación, actualización y
 * eliminación de activos en la colección `media-vault`.
 */
export const MEDIA_VAULT_FORENSIC_HOOKS: NonNullable<CollectionConfig['hooks']> = Object.freeze({
  afterChange: [
    ({ doc, operation, req }) => {
      const fileNameLiteral = String(doc['filename'] ?? 'UNKNOWN_ASSET');
      const mimeTypeLiteral = String(doc['mimeType'] ?? 'UNKNOWN_MIME');
      const operationCodeLiteral =
        operation === 'create'
          ? CLOUD_ASSET_INDEXED_OPERATION_CODE
          : CLOUD_ASSET_UPDATED_OPERATION_CODE;
      const correlationIdentifier = ResolveCorrelationIdentifier(
        req.headers?.get?.('x-floripa-correlation-id') ?? undefined,
      );

      emitMediaAssetLifecycleSignalAction(
        'INFO',
        operationCodeLiteral,
        correlationIdentifier,
        `Ativo multimídia processado (${operation}): ${fileNameLiteral}`,
        'CMS_MEDIA_ASSET_MUTATION',
        {
          fileNameLiteral,
          mimeTypeLiteral,
          fileSizeInBytesQuantity: typeof doc['filesize'] === 'number' ? doc['filesize'] : 0,
          hasOrganizationOwnerBoolean: Boolean(doc['organizationOwnerIdentifier']),
          operatorUserIdentifierLiteral: resolveOperatorIdentifierLiteral(req.user),
        },
      );
    },
  ],
  afterDelete: [
    ({ doc, id, req }) => {
      const fileNameLiteral = String(doc['filename'] ?? 'UNKNOWN_ASSET');
      const correlationIdentifier = ResolveCorrelationIdentifier(
        req.headers?.get?.('x-floripa-correlation-id') ?? undefined,
      );

      emitMediaAssetLifecycleSignalAction(
        'WARNING',
        CLOUD_ASSET_DELETED_OPERATION_CODE,
        correlationIdentifier,
        `Ativo multimídia removido do acervo: ${fileNameLiteral}`,
        'CMS_MEDIA_ASSET_DELETED',
        {
          deletedDocumentIdentifier: id,
          fileNameLiteral,
          mimeTypeLiteral: String(doc['mimeType'] ?? 'UNKNOWN_MIME'),
          operatorUserIdentifierLiteral: resolveOperatorIdentifierLiteral(req.user),
        },
      );
    },
  ],
});
