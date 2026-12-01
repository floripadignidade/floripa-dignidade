/**
 * @file tests/src/lib/core/telemetry/TransmitClientTelemetryBatch.spec.ts
 * @section Quality Assurance - TransmitClientTelemetryBatch Mirror Specification
 * @description Valida el transporte cliente-gateway `/api/telemetry/ingest`: retorno
 * temprano en lotes vacíos, guardia ante ausencia de `fetch`, fragmentación en sub-lotes
 * de hasta 20 señales, presupuesto `keepalive` (<= 60_000 bytes UTF-8), correlación
 * compartida `X-Floripa-Correlation-ID` y contención ante fallos HTTP o de red.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & ISO/IEC 25010).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';

import {
  CorrelationIdentifierSchema,
  type ITelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  TelemetrySignalSchema,
  TransmitClientTelemetryBatch,
} from '@floripa-dignidade/telemetry';

type TFetchMock = jest.Mock<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>;

const buildSampleTelemetrySignal = (
  sequenceNumberNumeric: number,
  messageContentLiteral = `Señal de prueba #${sequenceNumberNumeric}`,
): ITelemetrySignal =>
  TelemetrySignalSchema.parse({
    occurrenceTimestampISO: '2026-11-18T12:00:00.000Z',
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: ModuleIdentifierSchema.parse('CLIENT_TELEMETRY_QA_MIRROR'),
    operationCodeLiteral: OperationCodeSchema.parse('CLIENT_TELEMETRY_QA_EVENT'),
    correlationIdentifier: CorrelationIdentifierSchema.parse(
      '550e8400-e29b-41d4-a716-446655440000',
    ),
    messageContentLiteral,
    semanticIntentTag: 'QA_MIRROR_TELEMETRY_SIGNAL',
    contextMetadataSnapshot: Object.freeze({ sequenceNumberNumeric }),
  });

const createOkFetchResponse = (httpStatusNumeric = 202): Response =>
  ({ ok: true, status: httpStatusNumeric }) as unknown as Response;

const createErrorFetchResponse = (httpStatusNumeric = 500): Response =>
  ({ ok: false, status: httpStatusNumeric }) as unknown as Response;

const extractHeaderValueLiteral = (
  requestInit: RequestInit | undefined,
  headerNameLiteral: string,
): string | undefined => {
  const headersRecord = requestInit?.headers as Readonly<Record<string, string>> | undefined;
  return headersRecord?.[headerNameLiteral];
};

describe('TransmitClientTelemetryBatch', () => {
  const originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  let fetchMock: TFetchMock;

  beforeAll(() => {
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
      });
    }

    if (typeof globalThis.AbortSignal?.timeout !== 'function') {
      Object.defineProperty(globalThis.AbortSignal, 'timeout', {
        value: (): AbortSignal => new AbortController().signal,
        configurable: true,
      });
    }
  });

  beforeEach(() => {
    fetchMock = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>();
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      configurable: true,
      writable: true,
    });
  });

  afterAll(() => {
    if (originalFetchDescriptor !== undefined) {
      Object.defineProperty(globalThis, 'fetch', originalFetchDescriptor);
    }
  });

  it('debe retornar true inmediatamente sin invocar fetch cuando la colección está vacía', async () => {
    const isDeliveredBoolean = await TransmitClientTelemetryBatch([]);

    expect(isDeliveredBoolean).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('debe retornar false de forma segura cuando fetch no está disponible en el runtime', async () => {
    Object.defineProperty(globalThis, 'fetch', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    const isDeliveredBoolean = await TransmitClientTelemetryBatch([buildSampleTelemetrySignal(1)]);

    expect(isDeliveredBoolean).toBe(false);
  });

  it('debe despachar hacia /api/telemetry/ingest con X-Floripa-Correlation-ID y keepalive true en lotes pequeños', async () => {
    fetchMock.mockResolvedValueOnce(createOkFetchResponse(202));
    const inputSignalsCollection = [buildSampleTelemetrySignal(1), buildSampleTelemetrySignal(2)];

    const isDeliveredBoolean = await TransmitClientTelemetryBatch(inputSignalsCollection);

    expect(isDeliveredBoolean).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [targetUrlLiteral, requestInit] = fetchMock.mock.calls[0] ?? [];
    const correlationHeaderLiteral = extractHeaderValueLiteral(
      requestInit,
      'X-Floripa-Correlation-ID',
    );
    const parsedBodySnapshot = JSON.parse(String(requestInit?.body)) as {
      readonly signalsCollection: readonly ITelemetrySignal[];
    };

    expect(targetUrlLiteral).toBe('/api/telemetry/ingest');
    expect(requestInit?.method).toBe('POST');
    expect(requestInit?.keepalive).toBe(true);
    expect(CorrelationIdentifierSchema.safeParse(correlationHeaderLiteral).success).toBe(true);
    expect(parsedBodySnapshot.signalsCollection).toHaveLength(2);
  });

  it('debe respetar un endpoint personalizado y desactivar keepalive cuando el cuerpo supera 60_000 bytes', async () => {
    fetchMock.mockResolvedValueOnce(createOkFetchResponse(202));
    const oversizedSignal = buildSampleTelemetrySignal(1, 'A'.repeat(61_000));

    const isDeliveredBoolean = await TransmitClientTelemetryBatch(
      [oversizedSignal],
      'https://portal.example.org/api/telemetry/ingest',
    );

    expect(isDeliveredBoolean).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [targetUrlLiteral, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(targetUrlLiteral).toBe('https://portal.example.org/api/telemetry/ingest');
    expect(requestInit?.keepalive).toBe(false);
  });

  it('debe fragmentar colecciones extensas en sub-lotes de hasta 20 señales compartiendo correlación', async () => {
    fetchMock.mockResolvedValue(createOkFetchResponse(202));
    const extensiveSignalsCollection = Array.from({ length: 45 }, (_, indexNumeric) =>
      buildSampleTelemetrySignal(indexNumeric + 1),
    );

    const isDeliveredBoolean = await TransmitClientTelemetryBatch(extensiveSignalsCollection);

    expect(isDeliveredBoolean).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const chunkLengthsCollection = fetchMock.mock.calls.map(([, requestInit]) => {
      const parsedBody = JSON.parse(String(requestInit?.body)) as {
        readonly signalsCollection: readonly unknown[];
      };
      return parsedBody.signalsCollection.length;
    });
    const correlationHeadersSet = new Set(
      fetchMock.mock.calls.map(([, requestInit]) =>
        extractHeaderValueLiteral(requestInit, 'X-Floripa-Correlation-ID'),
      ),
    );

    expect(chunkLengthsCollection).toEqual([20, 20, 5]);
    expect(correlationHeadersSet.size).toBe(1);
  });

  it('debe detener la transmisión y retornar false si un sub-lote recibe respuesta HTTP no exitosa', async () => {
    fetchMock
      .mockResolvedValueOnce(createOkFetchResponse(202))
      .mockResolvedValueOnce(createErrorFetchResponse(500));

    const extensiveSignalsCollection = Array.from({ length: 45 }, (_, indexNumeric) =>
      buildSampleTelemetrySignal(indexNumeric + 1),
    );

    const isDeliveredBoolean = await TransmitClientTelemetryBatch(extensiveSignalsCollection);

    expect(isDeliveredBoolean).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('debe retornar false sin propagar excepciones ante un error de red en fetch', async () => {
    fetchMock.mockRejectedValueOnce(new Error('NETWORK_TIMEOUT_FAILURE'));

    const isDeliveredBoolean = await TransmitClientTelemetryBatch([buildSampleTelemetrySignal(1)]);

    expect(isDeliveredBoolean).toBe(false);
  });
});
