/**
 * @file apps/content-manager-system/src/infrastructure/governance/FetchCmsGovernanceMetrics.ts
 * @section CMS Governance - Real-Time Collection Metrics Loader
 * @description Consulta mediante la instancia local de Payload (`getPayload`) los recuentos
 * agregados de las colecciones `organizations`, `citizen-users` y `media-vault` para el
 * tablero ejecutivo del CMS, con medición SRE y contingencia segura ante fallos parciales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { getPayload, type Payload } from 'payload';

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import payloadConfigurationReference from '../../payload.config';
import {
  CmsGovernanceMetricsSchema,
  type ICmsGovernanceMetricsSnapshot,
} from '../telemetry/schemas/CmsTelemetryViewer.schema';

const METRICS_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'CMS_GOVERNANCE_METRICS_LOADER',
);

const METRICS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'FETCH_CMS_COLLECTION_COUNTS',
);

const METRICS_PARTIAL_FAULT_CODE: OperationCode = OperationCodeSchema.parse(
  'CMS_COLLECTION_COUNTS_PARTIAL_FALLBACK',
);

type TCmsCollectionSlugLiteral = 'organizations' | 'citizen-users' | 'media-vault';

const countCollectionSafelyAction = async (
  payloadInstance: Payload,
  collectionSlugLiteral: TCmsCollectionSlugLiteral,
): Promise<{ readonly totalQuantity: number; readonly hasFailedBoolean: boolean }> => {
  try {
    const countResult = await payloadInstance.count({
      collection: collectionSlugLiteral,
      overrideAccess: true,
    });
    return {
      totalQuantity: Math.max(0, Number(countResult.totalDocs) || 0),
      hasFailedBoolean: false,
    };
  } catch {
    return {
      totalQuantity: 0,
      hasFailedBoolean: true,
    };
  }
};

/**
 * Obtiene los recuentos agregados en tiempo real de `organizations`, `citizen-users` y `media-vault`.
 *
 * @param correlationIdentifierFallback - Identificador de correlación heredado de la sesión.
 * @returns {Promise<ICmsGovernanceMetricsSnapshot>} Métricas agregadas congeladas e inmutables.
 */
export const FetchCmsGovernanceMetrics = async (
  correlationIdentifierFallback?: string,
): Promise<ICmsGovernanceMetricsSnapshot> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    METRICS_MODULE_IDENTIFIER,
    METRICS_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ICmsGovernanceMetricsSnapshot> => {
      try {
        const payloadInstance = await getPayload({ config: payloadConfigurationReference });
        const [organizationsCountResult, citizenUsersCountResult, mediaVaultCountResult] =
          await Promise.all([
            countCollectionSafelyAction(payloadInstance, 'organizations'),
            countCollectionSafelyAction(payloadInstance, 'citizen-users'),
            countCollectionSafelyAction(payloadInstance, 'media-vault'),
          ]);

        const isPartialFallbackBoolean =
          organizationsCountResult.hasFailedBoolean ||
          citizenUsersCountResult.hasFailedBoolean ||
          mediaVaultCountResult.hasFailedBoolean;

        if (isPartialFallbackBoolean) {
          void EmitTelemetrySignal({
            occurrenceTimestampISO: new Date().toISOString(),
            severityLevelLiteral: 'WARNING',
            moduleIdentifierLiteral: METRICS_MODULE_IDENTIFIER,
            operationCodeLiteral: METRICS_PARTIAL_FAULT_CODE,
            correlationIdentifier,
            messageContentLiteral:
              'Degradación parcial al consultar conteos agregados de colecciones CMS.',
            semanticIntentTag: 'CMS_METRICS_PARTIAL_FALLBACK',
          });
        }

        return CmsGovernanceMetricsSchema.parse({
          organizationsCountQuantity: organizationsCountResult.totalQuantity,
          citizenUsersCountQuantity: citizenUsersCountResult.totalQuantity,
          mediaVaultCountQuantity: mediaVaultCountResult.totalQuantity,
          collectedAtTimestampISO: new Date().toISOString(),
          isPartialFallbackBoolean,
        });
      } catch (caughtError: unknown) {
        const errorMessageLiteral =
          caughtError instanceof Error ? caughtError.message : String(caughtError);
        const normalizedException = MapHttpErrorToException(500, 'CMS_METRICS_FETCH_FAILED', {
          originalErrorLiteral: errorMessageLiteral,
        });
        ReportForensicException(normalizedException, correlationIdentifier);

        return CmsGovernanceMetricsSchema.parse({
          organizationsCountQuantity: 0,
          citizenUsersCountQuantity: 0,
          mediaVaultCountQuantity: 0,
          collectedAtTimestampISO: new Date().toISOString(),
          isPartialFallbackBoolean: true,
        });
      }
    },
  );
};
