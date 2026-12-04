/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/[provider]/callback/route.ts
 * @section API Route Handler - OAuth 2.0 / OIDC PKCE Callback
 * @description Orquesta la recepción `GET` (Google, Facebook, gov.br) y `POST` `form_post`
 * (Apple ID) del callback federado OAuth/OIDC, verificando `state`, PKCE y asociando
 * la cuenta en `citizen_identities_ledger` + `citizen_federated_identities`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 7636.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { NextRequest, NextResponse } from 'next/server';

import {
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../../../_shared/EdgeIngestSecurityGuard';
import { ExecuteOAuthCallback } from '../../_shared/ExecuteOAuthCallback';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('API_OAUTH_CALLBACK_GATEWAY');
const CALLBACK_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_OAUTH_CALLBACK_GATEWAY');

interface IOAuthRouteContext {
  readonly params: Promise<{ readonly provider: string }>;
}

/** Manejador GET estándar para callbacks Google, Facebook y gov.br OIDC. */
export const GET = async (
  incomingRequestSnapshot: NextRequest,
  routeContext: IOAuthRouteContext,
): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-oauth-callback',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: false,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  const { provider: rawProviderSlugLiteral } = await routeContext.params;
  const searchParameters = incomingRequestSnapshot.nextUrl.searchParams;

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    CALLBACK_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> =>
      await ExecuteOAuthCallback(
        incomingRequestSnapshot,
        rawProviderSlugLiteral,
        {
          codeLiteral: searchParameters.get('code'),
          stateLiteral: searchParameters.get('state'),
          providerErrorLiteral: searchParameters.get('error'),
        },
        GATEWAY_MODULE_IDENTIFIER,
        correlationIdentifier,
      ),
  );
};

/** Manejador POST `form_post` requerido por Apple ID cuando solicita `name` y `email`. */
export const POST = async (
  incomingRequestSnapshot: NextRequest,
  routeContext: IOAuthRouteContext,
): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-oauth-callback-post',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: false,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  const { provider: rawProviderSlugLiteral } = await routeContext.params;

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    CALLBACK_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      const formDataSnapshot = await incomingRequestSnapshot.formData();
      const rawCode = formDataSnapshot.get('code');
      const rawState = formDataSnapshot.get('state');
      const rawError = formDataSnapshot.get('error');

      return await ExecuteOAuthCallback(
        incomingRequestSnapshot,
        rawProviderSlugLiteral,
        {
          codeLiteral: typeof rawCode === 'string' ? rawCode : null,
          stateLiteral: typeof rawState === 'string' ? rawState : null,
          providerErrorLiteral: typeof rawError === 'string' ? rawError : null,
        },
        GATEWAY_MODULE_IDENTIFIER,
        correlationIdentifier,
      );
    },
  );
};
