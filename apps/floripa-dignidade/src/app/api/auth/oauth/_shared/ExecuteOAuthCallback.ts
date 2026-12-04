/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/_shared/ExecuteOAuthCallback.ts
 * @section API Auth OAuth Gateway - Federated Callback Orchestrator (Atom)
 * @description Valida estado PKCE en tiempo constante (`VerifyOAuthStateToken`), ejecuta
 * el intercambio de código, vincula o registra la identidad en `citizen_identities_ledger`
 * y `citizen_federated_identities`, emite `__Host-fd_portal_session` y resuelve el destino
 * post-autenticación mediante `ResolveRoleDashboardRoute`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { DEFAULT_LOCALE_IDENTIFIER, type TSupportedLocale } from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  AnonymizeIdentityName,
  type IOAuthStateClaims,
  ResolveRoleDashboardRoute,
  SignPortalSessionToken,
  VerifyOAuthStateToken,
} from '@floripa-dignidade/identity';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import {
  ApplyPortalSessionCookieAction,
  ResolveIsSecureHttpsProtocolBoolean,
} from '../../session/logic/PortalSessionCookieHelpers';
import { ExchangeOAuthCodeAndFetchProfileAction } from './OAuthProviderExchange';
import {
  IsFederatedOAuthProviderBoolean,
  ResolveOAuthProviderConfiguration,
  ResolveOAuthProviderIdentifier,
  type TOAuthFederatedProviderIdentifier,
} from './OAuthProviderRegistry';
import {
  BuildOAuthErrorRedirectResponse,
  ClearOAuthStateCookiesAction,
  ReadOAuthStateTokenFromRequest,
} from './OAuthStateCookieHelpers';
import { ResolveOrProvisionFederatedCitizenAction } from './ResolveOrProvisionFederatedCitizen';

export interface IOAuthCallbackPayload {
  readonly codeLiteral: string | null;
  readonly stateLiteral: string | null;
  readonly providerErrorLiteral: string | null;
}

interface IOAuthVerifiedPrerequisites {
  readonly routeProviderIdentifier: TOAuthFederatedProviderIdentifier;
  readonly verifiedStateClaims: IOAuthStateClaims;
  readonly activeLocaleLiteral: TSupportedLocale;
}

type TOAuthPrerequisitesResolution =
  | { readonly success: true; readonly data: IOAuthVerifiedPrerequisites }
  | {
      readonly success: false;
      readonly errorCodeLiteral: string;
      readonly activeLocaleLiteral: string;
    };

const DEFAULT_FEDERATED_PUBLIC_NAME_LITERAL = 'CIDADÃO VERIFICADO';
const CALLBACK_COMPLETED_OPERATION_CODE = OperationCodeSchema.parse('OAUTH_CALLBACK_COMPLETED');

const verifyStringsConstantTimeBooleanAction = async (
  expectedLiteral: string,
  candidateLiteral: string,
): Promise<boolean> => {
  const encoder = new TextEncoder();
  const key = await globalThis.crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
  const expectedBuffer = encoder.encode(expectedLiteral);
  const candidateBuffer = encoder.encode(candidateLiteral);
  const macBuffer = await globalThis.crypto.subtle.sign('HMAC', key, expectedBuffer);
  return await globalThis.crypto.subtle.verify('HMAC', key, macBuffer, candidateBuffer);
};

const validateCallbackPrerequisitesAction = (
  routeProviderIdentifier: TOAuthFederatedProviderIdentifier | null,
  verifiedStateClaims: IOAuthStateClaims | null,
  callbackPayload: IOAuthCallbackPayload,
): string | null => {
  if (
    routeProviderIdentifier === null ||
    verifiedStateClaims === null ||
    !IsFederatedOAuthProviderBoolean(verifiedStateClaims.providerIdentifier) ||
    verifiedStateClaims.providerIdentifier !== routeProviderIdentifier
  ) {
    return 'OAUTH_STATE_INVALID_OR_EXPIRED';
  }

  if (
    callbackPayload.providerErrorLiteral !== null ||
    !callbackPayload.codeLiteral ||
    !callbackPayload.stateLiteral
  ) {
    return 'OAUTH_PROVIDER_AUTHORIZATION_DENIED';
  }

  return null;
};

const resolveOAuthVerificationPrerequisitesAction = async (
  incomingRequestSnapshot: NextRequest,
  rawProviderSlugLiteral: string,
  callbackPayloadSnapshot: IOAuthCallbackPayload,
): Promise<TOAuthPrerequisitesResolution> => {
  const rawStateTokenLiteral = ReadOAuthStateTokenFromRequest(incomingRequestSnapshot);
  const verifiedStateClaims = await VerifyOAuthStateToken(rawStateTokenLiteral);
  const activeLocaleLiteral: TSupportedLocale =
    verifiedStateClaims?.localeIdentifier ?? DEFAULT_LOCALE_IDENTIFIER;
  const routeProviderIdentifier = ResolveOAuthProviderIdentifier(rawProviderSlugLiteral);

  const prerequisiteErrorLiteral = validateCallbackPrerequisitesAction(
    routeProviderIdentifier,
    verifiedStateClaims,
    callbackPayloadSnapshot,
  );
  if (
    prerequisiteErrorLiteral !== null ||
    verifiedStateClaims === null ||
    routeProviderIdentifier === null
  ) {
    return {
      success: false,
      errorCodeLiteral: prerequisiteErrorLiteral ?? 'OAUTH_STATE_INVALID_OR_EXPIRED',
      activeLocaleLiteral,
    };
  }

  const isStateMatchedBoolean = await verifyStringsConstantTimeBooleanAction(
    verifiedStateClaims.stateLiteral,
    callbackPayloadSnapshot.stateLiteral ?? '',
  );
  if (!isStateMatchedBoolean) {
    return {
      success: false,
      errorCodeLiteral: 'OAUTH_CSRF_STATE_MISMATCH',
      activeLocaleLiteral,
    };
  }

  return {
    success: true,
    data: {
      routeProviderIdentifier,
      verifiedStateClaims,
      activeLocaleLiteral,
    },
  };
};

const executeFederatedProvisionAndSessionAction = async (
  prerequisites: IOAuthVerifiedPrerequisites,
  callbackPayloadSnapshot: IOAuthCallbackPayload,
  requestOriginLiteral: string,
  isSecureHttpsProtocolBoolean: boolean,
  gatewayModuleIdentifier: ModuleIdentifier,
  correlationIdentifier: CorrelationIdentifier,
): Promise<NextResponse> => {
  const environmentVariables = await ValidateEnvironmentContract(correlationIdentifier);
  const providerConfiguration = ResolveOAuthProviderConfiguration(
    prerequisites.routeProviderIdentifier,
    environmentVariables,
    requestOriginLiteral,
  );

  if (!providerConfiguration.isConfiguredBoolean) {
    return BuildOAuthErrorRedirectResponse(
      requestOriginLiteral,
      prerequisites.activeLocaleLiteral,
      'OAUTH_PROVIDER_NOT_CONFIGURED',
      correlationIdentifier,
      isSecureHttpsProtocolBoolean,
    );
  }

  const verifiedProfile = await ExchangeOAuthCodeAndFetchProfileAction(
    providerConfiguration,
    callbackPayloadSnapshot.codeLiteral ?? '',
    prerequisites.verifiedStateClaims.codeVerifierLiteral,
    prerequisites.verifiedStateClaims.nonceLiteral,
    correlationIdentifier,
  );

  const connectionSnapshot = {
    supabaseUrlLiteral: environmentVariables.SUPABASE_URL,
    serviceRoleKeySecret: environmentVariables.SUPABASE_SERVICE_ROLE_KEY,
    correlationIdentifier,
  };

  const resolvedCitizenSnapshot = await ResolveOrProvisionFederatedCitizenAction(
    connectionSnapshot,
    prerequisites.routeProviderIdentifier,
    verifiedProfile,
  );

  const anonymizedPublicNameLiteral = resolvedCitizenSnapshot.fullLegalNameLiteral
    ? await AnonymizeIdentityName(
        {
          fullLegalNameLiteral: resolvedCitizenSnapshot.fullLegalNameLiteral,
          anonymousPlaceholderLiteral: DEFAULT_FEDERATED_PUBLIC_NAME_LITERAL,
        },
        correlationIdentifier,
      )
    : DEFAULT_FEDERATED_PUBLIC_NAME_LITERAL;

  const signedSessionResult = await SignPortalSessionToken({
    identityIdentifier: resolvedCitizenSnapshot.citizenIdentifier,
    assignedAuthorityRoleLiteral: resolvedCitizenSnapshot.assignedAuthorityRoleLiteral,
    anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: resolvedCitizenSnapshot.trustWeightScoreNumeric,
    isSecureHttpsProtocolBoolean,
    correlationIdentifier,
  });

  const destinationPathLiteral = ResolveRoleDashboardRoute({
    assignedAuthorityRoleLiteral: resolvedCitizenSnapshot.assignedAuthorityRoleLiteral,
    localeIdentifier: prerequisites.activeLocaleLiteral,
    requestedNextPathLiteral: prerequisites.verifiedStateClaims.requestedNextPathLiteral,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: gatewayModuleIdentifier,
    operationCodeLiteral: CALLBACK_COMPLETED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Autenticación federada completada vía [${prerequisites.routeProviderIdentifier}].`,
    semanticIntentTag: 'OAUTH_FEDERATED_LOGIN_SUCCEEDED',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifier: prerequisites.routeProviderIdentifier,
      assignedAuthorityRoleLiteral: resolvedCitizenSnapshot.assignedAuthorityRoleLiteral,
      trustWeightScoreNumeric: resolvedCitizenSnapshot.trustWeightScoreNumeric,
    }),
  });

  const redirectResponse = NextResponse.redirect(
    new URL(destinationPathLiteral, requestOriginLiteral),
    302,
  );
  redirectResponse.headers.set('Cache-Control', 'no-store');
  redirectResponse.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);
  ApplyPortalSessionCookieAction(redirectResponse, signedSessionResult);
  ClearOAuthStateCookiesAction(redirectResponse, isSecureHttpsProtocolBoolean);
  return redirectResponse;
};

/**
 * Ejecuta el callback OAuth/OIDC completo y retorna redirección autenticada o contingencia.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP de callback.
 * @param rawProviderSlugLiteral - Segmento dinámico del proveedor.
 * @param callbackPayloadSnapshot - Datos leídos (query params o form body).
 * @param gatewayModuleIdentifier - Módulo telemétrico del gateway.
 * @param correlationIdentifier - Identificador de correlación SRE.
 * @returns {Promise<NextResponse>} Redirección HTTP con sesión configurada o error.
 */
export const ExecuteOAuthCallback = async (
  incomingRequestSnapshot: NextRequest,
  rawProviderSlugLiteral: string,
  callbackPayloadSnapshot: IOAuthCallbackPayload,
  gatewayModuleIdentifier: ModuleIdentifier,
  correlationIdentifier: CorrelationIdentifier,
): Promise<NextResponse> => {
  const isSecureHttpsProtocolBoolean = ResolveIsSecureHttpsProtocolBoolean(incomingRequestSnapshot);
  const requestOriginLiteral = incomingRequestSnapshot.nextUrl.origin;

  const prerequisitesResult = await resolveOAuthVerificationPrerequisitesAction(
    incomingRequestSnapshot,
    rawProviderSlugLiteral,
    callbackPayloadSnapshot,
  );

  if (!prerequisitesResult.success) {
    return BuildOAuthErrorRedirectResponse(
      requestOriginLiteral,
      prerequisitesResult.activeLocaleLiteral,
      prerequisitesResult.errorCodeLiteral,
      correlationIdentifier,
      isSecureHttpsProtocolBoolean,
    );
  }

  try {
    return await executeFederatedProvisionAndSessionAction(
      prerequisitesResult.data,
      callbackPayloadSnapshot,
      requestOriginLiteral,
      isSecureHttpsProtocolBoolean,
      gatewayModuleIdentifier,
      correlationIdentifier,
    );
  } catch {
    return BuildOAuthErrorRedirectResponse(
      requestOriginLiteral,
      prerequisitesResult.data.activeLocaleLiteral,
      'OAUTH_CALLBACK_EXCHANGE_FAILED',
      correlationIdentifier,
      isSecureHttpsProtocolBoolean,
    );
  }
};
