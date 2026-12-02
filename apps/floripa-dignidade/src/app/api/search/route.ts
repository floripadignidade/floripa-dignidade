/**
 * @file apps/floripa-dignidade/src/app/api/search/route.ts
 * @section API Route Handler - Federated Fuzzy Search Gateway
 * @description Orquestador Edge para búsqueda ciudadana instantánea sobre rutas,
 * comunicados de prensa y cuadernos de transparencia mediante `@floripa-dignidade/search-engine`
 * (`ExecuteFuzzySearch`), proyectando los resultados hacia `ISearchFeedbackResultItem[]`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  IDENTITY_ACCESS_ROLES_COLLECTION,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  VerifyPortalSessionToken,
} from '@floripa-dignidade/identity';
import { ExecuteFuzzySearch } from '@floripa-dignidade/search-engine';
import {
  type CorrelationIdentifier,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../_shared/EdgeIngestSecurityGuard';
import { BuildPortalSearchIndex } from './logic/BuildPortalSearchIndex';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('API_SEARCH_GATEWAY');
const SEARCH_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_PORTAL_SEARCH_GATEWAY');

const resolveValidatedSearchLocaleAction = (
  rawLocaleCandidate: string | undefined,
): TSupportedLocale => {
  const localeValidation = SupportedLocaleSchema.safeParse(rawLocaleCandidate);
  return localeValidation.success ? localeValidation.data : DEFAULT_LOCALE_IDENTIFIER;
};

const parseBoundedSearchLimitQuantity = (rawLimitLiteral: string | null): number => {
  const parsedLimitNumeric =
    rawLimitLiteral && /^\d+$/.test(rawLimitLiteral) ? Number.parseInt(rawLimitLiteral, 10) : 8;
  return Math.min(Math.max(parsedLimitNumeric, 1), 25);
};

const buildSearchErrorResponseAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): NextResponse => {
  const isNormalizedBoolean = caughtExecutionError instanceof GlobalBaseException;
  const normalizedException = isNormalizedBoolean
    ? caughtExecutionError
    : MapHttpErrorToException(500, 'UNEXPECTED_SEARCH_GATEWAY_FAULT', {
        correlationIdentifier,
      });

  if (!isNormalizedBoolean) {
    ReportForensicException(normalizedException, correlationIdentifier);
  }

  const isInternalErrorBoolean = normalizedException.httpStatusCodeNumeric >= 500;
  return NextResponse.json(
    {
      isOperationSuccessfulBoolean: false,
      errorIdentifierLiteral: normalizedException.operationalErrorCodeLiteral,
      trackingIdentifier: correlationIdentifier,
      ...(!isInternalErrorBoolean && {
        errorCodeLiteral: normalizedException.message,
      }),
    },
    {
      status: normalizedException.httpStatusCodeNumeric,
      headers: {
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    },
  );
};

const resolveRequestingRoleAction = async (
  incomingRequest: NextRequest,
  correlationIdentifier: CorrelationIdentifier,
) => {
  const sessionTokenLiteral =
    incomingRequest.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value ??
    incomingRequest.cookies.get(PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL)?.value;

  if (!sessionTokenLiteral) {
    return IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS;
  }

  const sessionSnapshot = await VerifyPortalSessionToken(sessionTokenLiteral, {
    correlationIdentifier,
  });

  return (
    sessionSnapshot?.assignedAuthorityRoleLiteral ??
    IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS
  );
};

/**
 * Manejador GET: Ejecuta búsqueda difusa acotada, localizada y filtrada por RBAC.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP GET con `?query=&locale=&limit=`.
 * @returns {Promise<NextResponse>} Resultados rankeados y filtrados sin fugas internas.
 */
export const GET = async (incomingRequestSnapshot: NextRequest): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-search',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: false,
    maximumRequestsPerWindowQuantity: 60,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    SEARCH_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      try {
        const { searchParams } = new URL(incomingRequestSnapshot.url);
        const searchQueryLiteral = searchParams.get('query')?.trim() ?? '';
        const resolvedLocaleLiteral = resolveValidatedSearchLocaleAction(
          searchParams.get('locale')?.trim(),
        );
        const boundedLimitQuantity = parseBoundedSearchLimitQuantity(searchParams.get('limit'));

        const requestingUserAuthorityRoleLiteral = await resolveRequestingRoleAction(
          incomingRequestSnapshot,
          correlationIdentifier,
        );

        const searchIndexCollection = BuildPortalSearchIndex(resolvedLocaleLiteral);
        const searchMatchesCollection = await ExecuteFuzzySearch(
          searchQueryLiteral,
          searchIndexCollection,
          requestingUserAuthorityRoleLiteral,
          {
            maximumResultsLimitQuantity: boundedLimitQuantity,
            correlationIdentifier,
          },
        );

        const resultsCollection = searchMatchesCollection.map((entitySnapshot) =>
          Object.freeze({
            entryIdentifier: entitySnapshot.searchableEntityIdentifier,
            entityCategoryLiteral: entitySnapshot.entityCategoryLiteral ?? 'INSTITUTIONAL_CONTENT',
            titleLiteral: entitySnapshot.titleLiteral,
            summarySnippetLiteral: entitySnapshot.contentDescriptionSnippet,
            targetRoutePathLiteral: entitySnapshot.internalPathRouteLiteral,
          }),
        );

        return NextResponse.json(
          {
            isOperationSuccessfulBoolean: true,
            trackingIdentifier: correlationIdentifier,
            resultsCollection,
          },
          {
            status: 200,
            headers: {
              'Cache-Control': 'no-store',
              'X-Floripa-Correlation-ID': correlationIdentifier,
            },
          },
        );
      } catch (caughtExecutionError: unknown) {
        return buildSearchErrorResponseAction(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
