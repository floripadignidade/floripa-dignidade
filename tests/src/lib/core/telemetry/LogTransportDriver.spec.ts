/**
 * @jest-environment node
 * @file tests/src/lib/core/telemetry/LogTransportDriver.spec.ts
 * @section Quality Assurance - LogTransportDriver Mirror Specification
 * @description Valida la asimetría de transporte servidor vs navegador, el cálculo
 * secuencial de cadena Merkle mediante Web Worker con semáforo de concurrencia,
 * persistencia en localStorage, debounce de 5 segundos, vaciado forzado ante
 * saturación (>= 20 señales) y sensores de ciclo de vida (hidden / online).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & ISO/IEC 25010).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';

import {
  CorrelationIdentifierSchema,
  GetTelemetryBufferSizeQuantity,
  type ITelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  QueueTelemetrySignalForTransportAction,
  ResetTelemetryTransportStateAction,
  RetrieveTelemetryBatchFromLocalStorage,
  TelemetrySignalSchema,
} from '@floripa-dignidade/telemetry';

type TFetchMock = jest.Mock<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>;

const VAULT_STORAGE_KEY_LITERAL = 'FLORIPA_DIGNIDADE_TELEMETRY_VAULT';
const SUPABASE_TEST_URL_LITERAL = 'https://telemetry-test.supabase.co';
const SUPABASE_TEST_KEY_SECRET =
  'sb_secret_test_service_role_key_for_log_transport_driver_spec_123456';

interface IEnvironmentBackupSnapshot {
  readonly nodeEnvironmentLiteral: string | undefined;
  readonly supabaseUrlLiteral: string | undefined;
  readonly supabaseServiceKeySecret: string | undefined;
}

interface IWorkerCounterReference {
  value: number;
}

let activeWorkerCallCounterReference: IWorkerCounterReference = { value: 0 };

class MockTelemetryWorker {
  public onmessage: ((messageEvent: { readonly data: unknown }) => void) | null = null;

  public postMessage(payloadSnapshot: { readonly transactionIdentifier: string }): void {
    activeWorkerCallCounterReference.value += 1;
    const hashHexLiteral = String(activeWorkerCallCounterReference.value).padStart(64, 'a');
    queueMicrotask(() => {
      this.onmessage?.({
        data: {
          transactionIdentifier: payloadSnapshot.transactionIdentifier,
          isOperationSuccessfulBoolean: true,
          resultData: { hash: hashHexLiteral },
        },
      });
    });
  }

  public terminate(): void {
    this.onmessage = null;
  }
}

const readProcessEnvironmentMap = (): Record<string, string | undefined> => {
  const processReference = Reflect.get(globalThis, 'process') as {
    readonly env: Record<string, string | undefined>;
  };
  return processReference.env;
};

const installBrowserEnvironmentMocks = (workerCallCounterReference: IWorkerCounterReference) => {
  activeWorkerCallCounterReference = workerCallCounterReference;

  const backingStorageMap = new Map<string, string>();
  const windowListenersMap = new Map<string, Array<() => void>>();
  const documentListenersMap = new Map<string, Array<() => void>>();

  const storageMock: Storage = {
    get length(): number {
      return backingStorageMap.size;
    },
    clear: (): void => backingStorageMap.clear(),
    getItem: (keyLiteral: string): string | null => backingStorageMap.get(keyLiteral) ?? null,
    key: (indexNumeric: number): string | null =>
      Array.from(backingStorageMap.keys())[indexNumeric] ?? null,
    removeItem: (keyLiteral: string): void => {
      backingStorageMap.delete(keyLiteral);
    },
    setItem: (keyLiteral: string, valueLiteral: string): void => {
      backingStorageMap.set(keyLiteral, valueLiteral);
    },
  };

  const documentMock = {
    visibilityState: 'visible' as 'visible' | 'hidden',
    addEventListener: (eventNameLiteral: string, listenerAction: () => void): void => {
      const existingListeners = documentListenersMap.get(eventNameLiteral) ?? [];
      documentListenersMap.set(eventNameLiteral, [...existingListeners, listenerAction]);
    },
  };

  const windowMock = {
    addEventListener: (eventNameLiteral: string, listenerAction: () => void): void => {
      const existingListeners = windowListenersMap.get(eventNameLiteral) ?? [];
      windowListenersMap.set(eventNameLiteral, [...existingListeners, listenerAction]);
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: storageMock,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'document', {
    value: documentMock,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'window', {
    value: windowMock,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'Worker', {
    value: MockTelemetryWorker,
    configurable: true,
    writable: true,
  });

  return {
    backingStorageMap,
    triggerDocumentVisibilityChange: (nextStateLiteral: 'visible' | 'hidden'): void => {
      documentMock.visibilityState = nextStateLiteral;
      for (const listenerAction of documentListenersMap.get('visibilitychange') ?? []) {
        listenerAction();
      }
    },
    triggerWindowOnlineEvent: (): void => {
      for (const listenerAction of windowListenersMap.get('online') ?? []) {
        listenerAction();
      }
    },
  };
};

const cleanupBrowserEnvironmentMocks = (): void => {
  for (const globalKeyLiteral of ['window', 'document', 'localStorage', 'Worker']) {
    Reflect.deleteProperty(globalThis, globalKeyLiteral);
  }
};

const buildSampleSignal = (sequenceNumberNumeric: number): ITelemetrySignal =>
  TelemetrySignalSchema.parse({
    occurrenceTimestampISO: '2026-11-19T12:00:00.000Z',
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: ModuleIdentifierSchema.parse('LOG_TRANSPORT_QA_MIRROR'),
    operationCodeLiteral: OperationCodeSchema.parse('LOG_TRANSPORT_QA_EVENT'),
    correlationIdentifier: CorrelationIdentifierSchema.parse(
      '550e8400-e29b-41d4-a716-446655440000',
    ),
    messageContentLiteral: `Señal de prueba #${sequenceNumberNumeric}`,
    semanticIntentTag: 'QA_MIRROR_TRANSPORT_TEST',
    contextMetadataSnapshot: Object.freeze({ sequenceNumberNumeric }),
  });

describe('LogTransportDriver', () => {
  const originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  let fetchMock: TFetchMock;
  let environmentBackupSnapshot: IEnvironmentBackupSnapshot;

  beforeAll(() => {
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
    }
    if (typeof globalThis.AbortSignal?.timeout !== 'function') {
      Object.defineProperty(globalThis.AbortSignal, 'timeout', {
        value: (): AbortSignal => new AbortController().signal,
        configurable: true,
      });
    }
  });

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
    ResetTelemetryTransportStateAction();
    cleanupBrowserEnvironmentMocks();

    const environmentMap = readProcessEnvironmentMap();
    environmentBackupSnapshot = {
      nodeEnvironmentLiteral: environmentMap['NODE_ENV'],
      supabaseUrlLiteral: environmentMap['SUPABASE_URL'],
      supabaseServiceKeySecret: environmentMap['SUPABASE_SERVICE_ROLE_KEY'],
    };

    environmentMap['NODE_ENV'] = 'production';
    environmentMap['SUPABASE_URL'] = SUPABASE_TEST_URL_LITERAL;
    environmentMap['SUPABASE_SERVICE_ROLE_KEY'] = SUPABASE_TEST_KEY_SECRET;

    fetchMock = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>();
    fetchMock.mockResolvedValue({ ok: true, status: 202 } as unknown as Response);
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    ResetTelemetryTransportStateAction();
    jest.clearAllTimers();
    jest.useRealTimers();
    cleanupBrowserEnvironmentMocks();

    const environmentMap = readProcessEnvironmentMap();
    environmentMap['NODE_ENV'] = environmentBackupSnapshot.nodeEnvironmentLiteral;
    environmentMap['SUPABASE_URL'] = environmentBackupSnapshot.supabaseUrlLiteral;
    environmentMap['SUPABASE_SERVICE_ROLE_KEY'] =
      environmentBackupSnapshot.supabaseServiceKeySecret;
  });

  afterAll(() => {
    if (originalFetchDescriptor !== undefined) {
      Object.defineProperty(globalThis, 'fetch', originalFetchDescriptor);
    }
  });

  it('debe despachar de inmediato hacia Supabase PostgREST en servidor sin Worker ni localStorage', async () => {
    cleanupBrowserEnvironmentMocks();

    await QueueTelemetrySignalForTransportAction(buildSampleSignal(1));
    await jest.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [targetEndpointLiteral, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(targetEndpointLiteral).toBe(
      `${SUPABASE_TEST_URL_LITERAL}/rest/v1/system_telemetry_logs`,
    );
    expect(requestInit?.method).toBe('POST');
    expect(requestInit?.headers).toMatchObject({
      apikey: SUPABASE_TEST_KEY_SECRET,
      Authorization: `Bearer ${SUPABASE_TEST_KEY_SECRET}`,
    });
  });

  it('debe calcular la cadena Merkle secuencial bajo concurrencia en navegador y persistir en localStorage', async () => {
    const workerCallCounterReference: IWorkerCounterReference = { value: 0 };
    const browserMocks = installBrowserEnvironmentMocks(workerCallCounterReference);

    const concurrentDispatchPromise = Promise.all([
      QueueTelemetrySignalForTransportAction(buildSampleSignal(1)),
      QueueTelemetrySignalForTransportAction(buildSampleSignal(2)),
    ]);

    await concurrentDispatchPromise;

    expect(workerCallCounterReference.value).toBe(2);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(GetTelemetryBufferSizeQuantity()).toBe(2);

    const persistedBatch = RetrieveTelemetryBatchFromLocalStorage();

    expect(persistedBatch).toHaveLength(2);
    expect(persistedBatch[0]?.previousEventHashFingerprint).toBeUndefined();
    expect(persistedBatch[0]?.contentHashFingerprint).toBe('1'.padStart(64, 'a'));
    expect(persistedBatch[1]?.previousEventHashFingerprint).toBe('1'.padStart(64, 'a'));
    expect(persistedBatch[1]?.contentHashFingerprint).toBe('2'.padStart(64, 'a'));
    expect(browserMocks.backingStorageMap.has(VAULT_STORAGE_KEY_LITERAL)).toBe(true);
  });

  it('debe aplicar debounce de 5 segundos en navegador y limpiar localStorage tras entrega HTTP 202', async () => {
    const workerCallCounterReference: IWorkerCounterReference = { value: 0 };
    const browserMocks = installBrowserEnvironmentMocks(workerCallCounterReference);

    await QueueTelemetrySignalForTransportAction(buildSampleSignal(1));

    await jest.advanceTimersByTimeAsync(4900);
    expect(fetchMock).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(150);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [targetEndpointLiteral, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(targetEndpointLiteral).toBe('/api/telemetry/ingest');
    expect(requestInit?.method).toBe('POST');
    expect(GetTelemetryBufferSizeQuantity()).toBe(0);
    expect(browserMocks.backingStorageMap.has(VAULT_STORAGE_KEY_LITERAL)).toBe(false);
  });

  it('debe forzar el vaciado inmediato al alcanzar 20 señales en búfer sin duplicar en el debounce', async () => {
    const workerCallCounterReference: IWorkerCounterReference = { value: 0 };
    installBrowserEnvironmentMocks(workerCallCounterReference);

    for (let indexNumeric = 1; indexNumeric <= 19; indexNumeric += 1) {
      await QueueTelemetrySignalForTransportAction(buildSampleSignal(indexNumeric));
    }

    expect(fetchMock).not.toHaveBeenCalled();
    expect(GetTelemetryBufferSizeQuantity()).toBe(19);

    await QueueTelemetrySignalForTransportAction(buildSampleSignal(20));
    await jest.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, firstInit] = fetchMock.mock.calls[0] ?? [];
    const parsedBatch = JSON.parse(String(firstInit?.body)) as {
      readonly signalsCollection: readonly ITelemetrySignal[];
    };
    expect(parsedBatch.signalsCollection).toHaveLength(20);

    await jest.advanceTimersByTimeAsync(5000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('debe retener señales en localStorage ante fallo HTTP en hidden y vaciarlas al reconectar online', async () => {
    const workerCallCounterReference: IWorkerCounterReference = { value: 0 };
    const browserMocks = installBrowserEnvironmentMocks(workerCallCounterReference);

    await QueueTelemetrySignalForTransportAction(buildSampleSignal(1));

    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 } as unknown as Response);
    browserMocks.triggerDocumentVisibilityChange('hidden');
    await jest.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(browserMocks.backingStorageMap.has(VAULT_STORAGE_KEY_LITERAL)).toBe(true);
    expect(RetrieveTelemetryBatchFromLocalStorage()).toHaveLength(1);

    fetchMock.mockResolvedValueOnce({ ok: true, status: 202 } as unknown as Response);
    browserMocks.triggerWindowOnlineEvent();
    await jest.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(browserMocks.backingStorageMap.has(VAULT_STORAGE_KEY_LITERAL)).toBe(false);
  });
});
