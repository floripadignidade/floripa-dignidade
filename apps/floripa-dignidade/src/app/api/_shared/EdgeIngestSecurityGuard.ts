/**
 * @file apps/floripa-dignidade/src/app/api/_shared/EdgeIngestSecurityGuard.ts
 * @section Edge Gateways - Origin & Rate Limit Security Guard
 * @description Protege los endpoints públicos Edge (`/api/analytics/events`,
 * `/api/telemetry/ingest`, `/api/presence/sync`, `/api/newsletter/subscribe`, `/api/search`)
 * validando `Origin` / `Referer` / `Sec-Fetch-Site` cuando aplica y cuota por IP (60 req/min).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 27001, ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

interface IRateLimitBucketEntry {
  readonly countQuantity: number;
  readonly windowResetEpochMilliseconds: number;
}

export interface IEdgeIngestSecurityGuardParameters {
  readonly incomingRequest: Request;
  readonly bucketNamespaceLiteral: string;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
  readonly requireOriginHeaderBoolean?: boolean;
  readonly maximumRequestsPerWindowQuantity?: number;
  readonly windowDurationInMillisecondsQuantity?: number;
}

const DEFAULT_MAX_REQUESTS_QUANTITY = 60;
const DEFAULT_WINDOW_DURATION_MILLISECONDS_QUANTITY = 60_000;
const MAXIMUM_TRACKED_BUCKETS_QUANTITY = 2_000;

const RATE_LIMIT_REJECTION_CODE: OperationCode = OperationCodeSchema.parse(
  'EDGE_RATE_LIMIT_EXCEEDED',
);
const ORIGIN_REJECTION_CODE: OperationCode = OperationCodeSchema.parse(
  'EDGE_ORIGIN_POLICY_REJECTED',
);

const edgeRateLimitBucketsMap = new Map<string, IRateLimitBucketEntry>();

const extractHostFromRawUrlAction = (rawUrlLiteral: string | undefined): string | null => {
  if (!rawUrlLiteral) return null;
  const trimmedLiteral = rawUrlLiteral.trim();
  if (trimmedLiteral.length === 0) return null;

  const normalizedLiteral = /^https?:\/\//i.test(trimmedLiteral)
    ? trimmedLiteral
    : `https://${trimmedLiteral}`;
  try {
    return new URL(normalizedLiteral).host.toLowerCase();
  } catch {
    return null;
  }
};

const collectAllowedHostsSetAction = (incomingRequest: Request): ReadonlySet<string> => {
  const allowedHostsSet = new Set<string>();
  const requestHostLiteral = extractHostFromRawUrlAction(incomingRequest.url);
  if (requestHostLiteral !== null) {
    allowedHostsSet.add(requestHostLiteral);
  }

  const headerHostLiteral = incomingRequest.headers.get('host')?.trim().toLowerCase();
  if (headerHostLiteral) {
    allowedHostsSet.add(headerHostLiteral);
  }

  const environmentMetadata = GatherEnvironmentMetadata();
  const environmentUrlCandidates = [
    environmentMetadata['NEXT_PUBLIC_SITE_URL'],
    environmentMetadata['VERCEL_URL'],
    environmentMetadata['VERCEL_BRANCH_URL'],
    environmentMetadata['VERCEL_PROJECT_PRODUCTION_URL'],
  ];

  for (const candidateUrlLiteral of environmentUrlCandidates) {
    const parsedHostLiteral = extractHostFromRawUrlAction(candidateUrlLiteral);
    if (parsedHostLiteral !== null) {
      allowedHostsSet.add(parsedHostLiteral);
    }
  }

  return allowedHostsSet;
};

const isAuthorizedOriginHeaderBoolean = (
  incomingRequest: Request,
  allowedHostsSet: ReadonlySet<string>,
): boolean => {
  const environmentMetadata = GatherEnvironmentMetadata();
  if (environmentMetadata['NODE_ENV'] === 'test') {
    return true;
  }

  const originHeaderLiteral = incomingRequest.headers.get('origin');
  if (originHeaderLiteral !== null) {
    const originHostLiteral = extractHostFromRawUrlAction(originHeaderLiteral);
    return originHostLiteral !== null && allowedHostsSet.has(originHostLiteral);
  }

  const refererHeaderLiteral = incomingRequest.headers.get('referer');
  if (refererHeaderLiteral !== null) {
    const refererHostLiteral = extractHostFromRawUrlAction(refererHeaderLiteral);
    return refererHostLiteral !== null && allowedHostsSet.has(refererHostLiteral);
  }

  return incomingRequest.headers.get('sec-fetch-site') === 'same-origin';
};

const resolveClientIpBucketKeyAction = (
  incomingRequest: Request,
  bucketNamespaceLiteral: string,
): string => {
  const forwardedForLiteral = incomingRequest.headers.get('x-forwarded-for');
  const firstForwardedIpLiteral = forwardedForLiteral?.split(',')[0]?.trim();
  const realIpLiteral = incomingRequest.headers.get('x-real-ip')?.trim();
  const resolvedIpLiteral = firstForwardedIpLiteral || realIpLiteral || 'unknown-client';

  return `${bucketNamespaceLiteral}:${resolvedIpLiteral}`;
};

const pruneExpiredRateLimitBucketsAction = (currentEpochMilliseconds: number): void => {
  if (edgeRateLimitBucketsMap.size < MAXIMUM_TRACKED_BUCKETS_QUANTITY) {
    return;
  }

  for (const [bucketKeyLiteral, entrySnapshot] of edgeRateLimitBucketsMap.entries()) {
    if (entrySnapshot.windowResetEpochMilliseconds <= currentEpochMilliseconds) {
      edgeRateLimitBucketsMap.delete(bucketKeyLiteral);
    }
  }
};

const checkRateLimitQuotaAction = (
  bucketKeyLiteral: string,
  maximumRequestsQuantity: number,
  windowDurationMillisecondsQuantity: number,
): { readonly isAllowedBoolean: boolean; readonly retryAfterSecondsQuantity: number } => {
  const currentEpochMilliseconds = Date.now();
  pruneExpiredRateLimitBucketsAction(currentEpochMilliseconds);

  const existingEntry = edgeRateLimitBucketsMap.get(bucketKeyLiteral);
  if (!existingEntry || existingEntry.windowResetEpochMilliseconds <= currentEpochMilliseconds) {
    edgeRateLimitBucketsMap.set(bucketKeyLiteral, {
      countQuantity: 1,
      windowResetEpochMilliseconds: currentEpochMilliseconds + windowDurationMillisecondsQuantity,
    });
    return { isAllowedBoolean: true, retryAfterSecondsQuantity: 0 };
  }

  if (existingEntry.countQuantity >= maximumRequestsQuantity) {
    const remainingMilliseconds = Math.max(
      1_000,
      existingEntry.windowResetEpochMilliseconds - currentEpochMilliseconds,
    );
    return {
      isAllowedBoolean: false,
      retryAfterSecondsQuantity: Math.ceil(remainingMilliseconds / 1_000),
    };
  }

  edgeRateLimitBucketsMap.set(bucketKeyLiteral, {
    countQuantity: existingEntry.countQuantity + 1,
    windowResetEpochMilliseconds: existingEntry.windowResetEpochMilliseconds,
  });
  return { isAllowedBoolean: true, retryAfterSecondsQuantity: 0 };
};

/**
 * Ejecuta validación perimetral de origen/CSRF y cuota de peticiones por IP en Edge Gateways.
 *
 * @param parametersSnapshot - Solicitud entrante, namespace de cuota y correlación SRE.
 * @returns {NextResponse | null} Respuesta `403` / `429` si fue bloqueada, o `null` si procede.
 */
export const ValidateEdgeIngestSecurityGuard = (
  parametersSnapshot: IEdgeIngestSecurityGuardParameters,
): NextResponse | null => {
  const {
    incomingRequest,
    bucketNamespaceLiteral,
    gatewayModuleIdentifier,
    correlationIdentifier,
    maximumRequestsPerWindowQuantity = DEFAULT_MAX_REQUESTS_QUANTITY,
    windowDurationInMillisecondsQuantity = DEFAULT_WINDOW_DURATION_MILLISECONDS_QUANTITY,
  } = parametersSnapshot;
  const shouldRequireOriginHeaderBoolean = parametersSnapshot.requireOriginHeaderBoolean ?? true;

  if (shouldRequireOriginHeaderBoolean) {
    const allowedHostsSet = collectAllowedHostsSetAction(incomingRequest);
    if (!isAuthorizedOriginHeaderBoolean(incomingRequest, allowedHostsSet)) {
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'WARNING',
        moduleIdentifierLiteral: gatewayModuleIdentifier,
        operationCodeLiteral: ORIGIN_REJECTION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'Solicitud bloqueada por política de origen Edge.',
        semanticIntentTag: 'EDGE_ORIGIN_POLICY_VIOLATION',
        contextMetadataSnapshot: Object.freeze({ bucketNamespaceLiteral }),
      });

      return NextResponse.json(
        {
          isOperationSuccessfulBoolean: false,
          errorIdentifierLiteral: 'UNAUTHORIZED_ACCESS',
          trackingIdentifier: correlationIdentifier,
        },
        {
          status: 403,
          headers: {
            'Cache-Control': 'no-store',
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
        },
      );
    }
  }

  const bucketKeyLiteral = resolveClientIpBucketKeyAction(incomingRequest, bucketNamespaceLiteral);
  const quotaOutcome = checkRateLimitQuotaAction(
    bucketKeyLiteral,
    maximumRequestsPerWindowQuantity,
    windowDurationInMillisecondsQuantity,
  );

  if (!quotaOutcome.isAllowedBoolean) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: gatewayModuleIdentifier,
      operationCodeLiteral: RATE_LIMIT_REJECTION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Cuota máxima de peticiones por minuto excedida en gateway Edge.',
      semanticIntentTag: 'EDGE_RATE_LIMIT_PROTECTION',
      contextMetadataSnapshot: Object.freeze({
        bucketNamespaceLiteral,
        retryAfterSecondsQuantity: quotaOutcome.retryAfterSecondsQuantity,
      }),
    });

    return NextResponse.json(
      {
        isOperationSuccessfulBoolean: false,
        errorIdentifierLiteral: 'RATE_LIMIT_EXCEEDED',
        trackingIdentifier: correlationIdentifier,
      },
      {
        status: 429,
        headers: {
          'Cache-Control': 'no-store',
          'Retry-After': String(quotaOutcome.retryAfterSecondsQuantity),
          'X-Floripa-Correlation-ID': correlationIdentifier,
        },
      },
    );
  }

  return null;
};
