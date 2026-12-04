/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/[provider]/start/route.ts
 * @section API Route Handler - OAuth 2.0 / OIDC PKCE Authorization Start
 * @description Genera desafío PKCE (`S256`), `state` y `nonce` aleatorios, firma la
 * cookie temporal `HttpOnly` `__Host-fd_oauth_state` (`TTL 600 s`) y redirige al
 * endpoint de autorización del proveedor (`GOOGLE`, `APPLE`, `FACEBOOK`, `GOV_BR`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 7636.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GenerateOAuthPkceChallenge, SignOAuthStateToken } from '@floripa-dignidade/identity';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ValidateEdgeIngestSecurityGuard } from '../../../../_shared/EdgeIngestSecurityGuard';
import { ResolveIsSecureHttpsProtocolBoolean } from '../../../session/logic/PortalSessionCookieHelpers';
import {
  ResolveOAuthProviderConfiguration,
  ResolveOAuthProviderIdentifier,
} from '../../_shared/OAuthProviderRegistry';
import {
  ApplyOAuthStateCookieAction,
  BuildOAuthErrorRedirectResponse,
  ResolveSafeOAuthLocaleLiteral,
} from '../../_shared/OAuthStateCookieHelpers';

export const runtime = 'edge';

const GATEWAY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('API_OAUTH_START_GATEWAY');
const START_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_OAUTH_AUTHORIZATION_START');
const REDIRECT_ISSUED_OPERATION_CODE = OperationCodeSchema.parse('OAUTH_AUTHORIZATION_REDIRECTED');

interface IOAuthRouteContext {
  readonly params: Promise<{ readonly provider: string }>;
}

/**
 * Manejador GET: Inicia flujo OAuth 2.0 / OIDC PKCE (`S256`) para el proveedor indicado.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP GET entrante.
 * @param routeContext - Parámetros dinámicos Next.js (`[provider]`).
 * @returns {Promise<NextResponse>} Redirección `302` hacia el proveedor o contingencia segura.
 */
export const GET = async (
  incomingRequestSnapshot: NextRequest,
  routeContext: IOAuthRouteContext,
): Promise<NextResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequestSnapshot.headers.get('x-floripa-correlation-id'),
  );

  const securityGuardResponse = ValidateEdgeIngestSecurityGuard({
    incomingRequest: incomingRequestSnapshot,
    bucketNamespaceLiteral: 'portal-oauth-start',
    gatewayModuleIdentifier: GATEWAY_MODULE_IDENTIFIER,
    correlationIdentifier,
    requireOriginHeaderBoolean: false,
  });
  if (securityGuardResponse !== null) {
    return securityGuardResponse;
  }

  const { provider: rawProviderSlugLiteral } = await routeContext.params;
  const searchParameters = incomingRequestSnapshot.nextUrl.searchParams;
  const safeLocaleLiteral: TSupportedLocale = ResolveSafeOAuthLocaleLiteral(
    searchParameters.get('locale'),
  );
  const requestedNextPathLiteral = searchParameters.get('next');
  const isSecureHttpsProtocolBoolean = ResolveIsSecureHttpsProtocolBoolean(incomingRequestSnapshot);
  const requestOriginLiteral = incomingRequestSnapshot.nextUrl.origin;

  return await TraceExecutionTime(
    GATEWAY_MODULE_IDENTIFIER,
    START_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<NextResponse> => {
      const providerIdentifier = ResolveOAuthProviderIdentifier(rawProviderSlugLiteral);
      if (providerIdentifier === null) {
        return BuildOAuthErrorRedirectResponse(
          requestOriginLiteral,
          safeLocaleLiteral,
          'UNSUPPORTED_OAUTH_PROVIDER',
          correlationIdentifier,
          isSecureHttpsProtocolBoolean,
        );
      }

      try {
        const environmentVariables = await ValidateEnvironmentContract(correlationIdentifier);
        const providerConfiguration = ResolveOAuthProviderConfiguration(
          providerIdentifier,
          environmentVariables,
          requestOriginLiteral,
        );

        if (!providerConfiguration.isConfiguredBoolean) {
          return BuildOAuthErrorRedirectResponse(
            requestOriginLiteral,
            safeLocaleLiteral,
            'OAUTH_PROVIDER_NOT_CONFIGURED',
            correlationIdentifier,
            isSecureHttpsProtocolBoolean,
          );
        }

        const pkceChallengeSnapshot = await GenerateOAuthPkceChallenge();
        const signedStateTokenLiteral = await SignOAuthStateToken({
          stateLiteral: pkceChallengeSnapshot.stateLiteral,
          nonceLiteral: pkceChallengeSnapshot.nonceLiteral,
          codeVerifierLiteral: pkceChallengeSnapshot.codeVerifierLiteral,
          providerIdentifier,
          localeIdentifier: safeLocaleLiteral,
          requestedNextPathLiteral,
        });

        const authorizationUrl = new URL(providerConfiguration.authorizationEndpointUrlLiteral);
        authorizationUrl.searchParams.set('client_id', providerConfiguration.clientIdentifier);
        authorizationUrl.searchParams.set('redirect_uri', providerConfiguration.redirectUriLiteral);
        authorizationUrl.searchParams.set('response_type', 'code');
        authorizationUrl.searchParams.set('scope', providerConfiguration.scopeLiteral);
        authorizationUrl.searchParams.set('state', pkceChallengeSnapshot.stateLiteral);
        authorizationUrl.searchParams.set(
          'code_challenge',
          pkceChallengeSnapshot.codeChallengeLiteral,
        );
        authorizationUrl.searchParams.set(
          'code_challenge_method',
          pkceChallengeSnapshot.codeChallengeMethodLiteral,
        );

        if (providerConfiguration.supportsOidcNonceBoolean) {
          authorizationUrl.searchParams.set('nonce', pkceChallengeSnapshot.nonceLiteral);
        }
        if (providerConfiguration.responseModeLiteral === 'form_post') {
          authorizationUrl.searchParams.set('response_mode', 'form_post');
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: GATEWAY_MODULE_IDENTIFIER,
          operationCodeLiteral: REDIRECT_ISSUED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: `Desafío PKCE generado e inicio OAuth emitido para [${providerIdentifier}].`,
          semanticIntentTag: 'OAUTH_PKCE_START_REDIRECTED',
          contextMetadataSnapshot: Object.freeze({
            providerIdentifier,
            localeIdentifier: safeLocaleLiteral,
            isSecureHttpsProtocolBoolean,
          }),
        });

        const redirectResponse = NextResponse.redirect(authorizationUrl, 302);
        redirectResponse.headers.set('Cache-Control', 'no-store');
        redirectResponse.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);
        ApplyOAuthStateCookieAction(
          redirectResponse,
          signedStateTokenLiteral,
          isSecureHttpsProtocolBoolean,
        );
        return redirectResponse;
      } catch {
        return BuildOAuthErrorRedirectResponse(
          requestOriginLiteral,
          safeLocaleLiteral,
          'OAUTH_START_RUNTIME_FAULT',
          correlationIdentifier,
          isSecureHttpsProtocolBoolean,
        );
      }
    },
  );
};
