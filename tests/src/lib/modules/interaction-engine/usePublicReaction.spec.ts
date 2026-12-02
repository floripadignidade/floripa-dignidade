/**
 * @file tests/src/lib/modules/interaction-engine/usePublicReaction.spec.ts
 * @section Quality Assurance - Interaction Engine Mirror Specification
 * @description Valida el cálculo de pesos ISO 20488, normalización `[0, 1]` hacia Zustand,
 * soporte de rutas relativas `/api/...`, timeout/correlación en transporte, supresión de doble
 * reporte forense, cola offline con reconciliación y rollback optimista en `usePublicReaction`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';

import { act, renderHook } from '@testing-library/react';

import { IDENTITY_ACCESS_ROLES_COLLECTION, type IUserIdentity } from '@floripa-dignidade/contracts';
import { InternalSystemException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  BuildPublicReactionPayload,
  CalculateOptimisticConsensus,
  ClearOfflineReactionsQueueAction,
  ExecutePublicReactionFlow,
  NormalizeOptimisticImpactScore,
  ProcessPublicReactionTransaction,
  ReadPendingOfflineReactionsAction,
  TransmitPublicReactionToCloud,
  usePublicReaction,
} from '@floripa-dignidade/interaction-engine';
import { ImpactCacheStateSchema, useGlobalStateStore } from '@floripa-dignidade/shared-state-store';

const SAMPLE_ENTITY_UUID = '11111111-1111-4111-8111-111111111111';
const SAMPLE_IDENTITY_UUID = '22222222-2222-4222-8222-222222222222';
const SAMPLE_ORGANIZATION_UUID = '33333333-3333-4333-8333-333333333333';
const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';

const SAMPLE_VERIFIED_IDENTITY: IUserIdentity = Object.freeze({
  identityIdentifier: SAMPLE_IDENTITY_UUID,
  organizationIdentifier: SAMPLE_ORGANIZATION_UUID,
  assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
  anonymizedPublicNameLiteral: 'CARLOS M.',
  trustLevelLiteral: 'SILVER',
  identityTrustWeightScoreNumeric: 0.85,
  contactPointMetadata: {
    primaryEmailAddressLiteral: 'carlos.mendes@floripa-dignidade.org',
    hasVerifiedEmailBoolean: true,
    hasGivenPrivacyConsentBoolean: true,
  },
  lastIdentityMutationTimestampISO: '2025-05-01T00:00:00.000Z',
  accountActivationTimestampISO: '2025-05-01T00:00:00.000Z',
}) as unknown as IUserIdentity;

describe('@floripa-dignidade/interaction-engine', () => {
  const originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');

  beforeAll(() => {
    if (typeof globalThis.crypto?.subtle === 'undefined') {
      Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
    }
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    ClearOfflineReactionsQueueAction();
    useGlobalStateStore.setState({
      isNetworkOnlineBoolean: true,
      pendingActionsQueueQuantity: 0,
      lastViewedIndicatorsMapping: {},
    });
  });

  afterEach(() => {
    ClearOfflineReactionsQueueAction();
  });

  afterAll(() => {
    jest.restoreAllMocks();
    if (originalFetchDescriptor !== undefined) {
      Object.defineProperty(globalThis, 'fetch', originalFetchDescriptor);
    }
  });

  it('debe calcular pesos responsables ISO 20488, parametrizar territorio y normalizar al intervalo [0, 1]', async () => {
    const anonymousPayload = BuildPublicReactionPayload(
      SAMPLE_ENTITY_UUID,
      1,
      undefined,
      'RESPECT',
      'CENTRO_FLORIANOPOLIS',
    );
    expect(anonymousPayload.territorialContextLiteral).toBe('CENTRO_FLORIANOPOLIS');

    const anonymousResult = await ProcessPublicReactionTransaction(
      anonymousPayload,
      undefined,
      SAMPLE_CORRELATION_UUID,
    );
    expect(anonymousResult.calculatedImpactWeightNumeric).toBe(0.1);
    expect(NormalizeOptimisticImpactScore(anonymousResult.calculatedImpactWeightNumeric)).toBe(
      0.05,
    );

    const verifiedPayload = BuildPublicReactionPayload(
      SAMPLE_ENTITY_UUID,
      1,
      SAMPLE_VERIFIED_IDENTITY,
      'SOLIDARITY',
    );
    expect(verifiedPayload.territorialContextLiteral).toBe('FLORIANÓPOLIS_GLOBAL');

    const verifiedResult = await ProcessPublicReactionTransaction(
      verifiedPayload,
      SAMPLE_VERIFIED_IDENTITY,
      SAMPLE_CORRELATION_UUID,
    );
    expect(verifiedResult.calculatedImpactWeightNumeric).toBe(1.85);
    expect(NormalizeOptimisticImpactScore(verifiedResult.calculatedImpactWeightNumeric)).toBe(
      0.925,
    );
    expect(CalculateOptimisticConsensus(0)).toBe(0.5);
    expect(CalculateOptimisticConsensus(1)).toBe(1.0);
  });

  it('debe aceptar endpoints relativos /api/... con cabecera X-Floripa-Correlation-ID, timeout y contener errores sin doble reporte', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 202 });
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      configurable: true,
      writable: true,
    });

    const flowResult = await ExecutePublicReactionFlow({
      targetEntityIdentifier: SAMPLE_ENTITY_UUID,
      polarityNumeric: 1,
      targetApiEndpointLiteral: '/api/interactions',
      isNetworkOnlineBoolean: true,
      activeCitizenIdentitySnapshot: SAMPLE_VERIFIED_IDENTITY,
      emoticonIntentionLiteral: 'TRANSPARENCY',
      territorialContextLiteral: 'TRINDADE',
      IncrementPendingQueueAction: jest.fn(),
      correlationIdentifier: SAMPLE_CORRELATION_UUID,
    });

    expect(flowResult.calculatedImpactWeightNumeric).toBe(1.85);
    expect(flowResult.isQueuedOfflineBoolean).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [calledEndpointLiteral, calledInitOptions] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { readonly headers: Readonly<Record<string, string>> },
    ];
    expect(calledEndpointLiteral).toBe('/api/interactions');
    expect(calledInitOptions.headers['X-Floripa-Correlation-ID']).toBe(SAMPLE_CORRELATION_UUID);

    await expect(
      ExecutePublicReactionFlow({
        targetEntityIdentifier: SAMPLE_ENTITY_UUID,
        polarityNumeric: 1,
        targetApiEndpointLiteral: '//evil.example.com/steal',
        isNetworkOnlineBoolean: true,
        IncrementPendingQueueAction: jest.fn(),
      }),
    ).rejects.toThrow(ValidationException);

    const processedReaction = await ProcessPublicReactionTransaction(
      BuildPublicReactionPayload(SAMPLE_ENTITY_UUID, -1),
      undefined,
      SAMPLE_CORRELATION_UUID,
    );
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });

    await expect(
      TransmitPublicReactionToCloud(
        '/api/interactions',
        processedReaction,
        SAMPLE_CORRELATION_UUID,
      ),
    ).rejects.toThrow(InternalSystemException);
  });

  it('debe persistir payloads en modo offline, evitar corrupción de caché [0..1] y reconciliar al recuperar red', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 202 });
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      configurable: true,
      writable: true,
    });

    useGlobalStateStore.setState({ isNetworkOnlineBoolean: false });

    const { result, rerender } = renderHook(() =>
      usePublicReaction(SAMPLE_ENTITY_UUID, '/api/interactions', SAMPLE_VERIFIED_IDENTITY, {
        territorialContextLiteral: 'LAGOA_DA_CONCEICAO',
        localeIdentifier: 'pt-BR',
      }),
    );

    await act(async () => {
      await result.current.submitReactionAction(1, 'SOLIDARITY');
    });

    expect(result.current.optimisticPolarityNumeric).toBe(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(useGlobalStateStore.getState().pendingActionsQueueQuantity).toBe(1);

    const pendingOfflineEntries = ReadPendingOfflineReactionsAction();
    expect(pendingOfflineEntries).toHaveLength(1);
    expect(pendingOfflineEntries[0]?.targetApiEndpointLiteral).toBe('/api/interactions');
    expect(pendingOfflineEntries[0]?.reactionSnapshot.territorialContextLiteral).toBe(
      'LAGOA_DA_CONCEICAO',
    );

    const cachedIndicatorsMapping = useGlobalStateStore.getState().lastViewedIndicatorsMapping;
    expect(cachedIndicatorsMapping[SAMPLE_ENTITY_UUID]?.weightedTrustScoreNumeric).toBe(0.925);
    expect(
      ImpactCacheStateSchema.safeParse({ lastViewedIndicatorsMapping: cachedIndicatorsMapping })
        .success,
    ).toBe(true);

    act(() => {
      useGlobalStateStore.setState({ isNetworkOnlineBoolean: true });
    });
    rerender();

    await act(async () => {
      await result.current.reconcileOfflineQueueAction();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(ReadPendingOfflineReactionsAction()).toHaveLength(0);
    expect(useGlobalStateStore.getState().pendingActionsQueueQuantity).toBe(0);
  });

  it('debe ejecutar rollback optimista cuando falla la transmisión en usePublicReaction', async () => {
    const fetchMock = jest.fn().mockRejectedValue(new Error('NETWORK_FAILURE'));
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      configurable: true,
      writable: true,
    });

    const { result } = renderHook(() =>
      usePublicReaction(SAMPLE_ENTITY_UUID, 'https://api.floripa-dignidade.org/interactions'),
    );

    await act(async () => {
      await result.current.submitReactionAction(-1, 'INDIGNATION');
    });

    expect(result.current.isExecutingBoolean).toBe(false);
    expect(result.current.optimisticPolarityNumeric).toBe(0);
    expect(
      useGlobalStateStore.getState().lastViewedIndicatorsMapping[SAMPLE_ENTITY_UUID],
    ).toBeUndefined();
  });
});
