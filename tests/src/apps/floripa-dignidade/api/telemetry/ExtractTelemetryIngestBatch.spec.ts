/**
 * @jest-environment node
 * @file tests/src/apps/floripa-dignidade/api/telemetry/ExtractTelemetryIngestBatch.spec.ts
 * @section Quality Assurance - ExtractTelemetryIngestBatch Mirror Specification
 * @description Suite espejo para el átomo perimetral `ExtractTelemetryIngestBatch`:
 * valida el escudo anti-DoS de 64 KiB (cabecera `content-length` y bytes UTF-8
 * multibyte -> HTTP 413), cuerpos vacíos y JSON malformado (HTTP 400), límite de
 * 25 señales por lote, normalización polimórfica y sellado inmutable.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & ISO/IEC 25010).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  CorrelationIdentifierSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

// eslint-disable-next-line @nx/enforce-module-boundaries
import { ExtractTelemetryIngestBatch } from '../../../../../../apps/floripa-dignidade/src/app/api/telemetry/ingest/logic/ExtractTelemetryIngestBatch';
// eslint-disable-next-line @nx/enforce-module-boundaries
import {
  MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY,
  MAXIMUM_TELEMETRY_BATCH_SIZE_QUANTITY,
} from '../../../../../../apps/floripa-dignidade/src/app/api/telemetry/ingest/schemas/TelemetryIngestRequest.schema';

const DEFAULT_TEST_CORRELATION_IDENTIFIER: CorrelationIdentifier =
  CorrelationIdentifierSchema.parse('550e8400-e29b-41d4-a716-446655440000');

const buildValidSignalSnapshot = (
  correlationIdentifier: CorrelationIdentifier,
  sequenceNumberNumeric = 1,
) =>
  Object.freeze({
    occurrenceTimestampISO: '2026-11-19T12:00:00.000Z',
    severityLevelLiteral: 'INFO' as const,
    moduleIdentifierLiteral: 'CLIENT_INGEST_TEST_MODULE',
    operationCodeLiteral: 'CLIENT_INGEST_TEST_EVENT',
    correlationIdentifier,
    messageContentLiteral: `Mensaje de prueba telemétrica #${sequenceNumberNumeric}`,
    semanticIntentTag: 'TELEMETRY_INGEST_TEST',
    contextMetadataSnapshot: Object.freeze({ sequenceNumberNumeric }),
  });

const createMockIngestRequest = (
  bodyTextLiteral: string,
  contentLengthHeaderLiteral?: string,
): Request => {
  const requestHeaders = new Headers();
  requestHeaders.set('Content-Type', 'application/json');

  if (contentLengthHeaderLiteral !== undefined) {
    requestHeaders.set('content-length', contentLengthHeaderLiteral);
  }

  return new Request('https://portal.floripadignidade.org/api/telemetry/ingest', {
    method: 'POST',
    headers: requestHeaders,
    body: bodyTextLiteral,
  });
};

describe('ExtractTelemetryIngestBatch', () => {
  beforeAll(() => {
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
      });
    }
  });

  describe('Escudo Anti-DoS y Validación de Longitud (HTTP 413)', () => {
    it('debe rechazar preventivamente si la cabecera content-length declara más de 64 KiB', async () => {
      const declaredSizeNumeric = MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY + 1;
      const mockRequest = createMockIngestRequest('{}', String(declaredSizeNumeric));

      const executionPromise = ExtractTelemetryIngestBatch(
        mockRequest,
        DEFAULT_TEST_CORRELATION_IDENTIFIER,
      );

      await expect(executionPromise).rejects.toThrow(ValidationException);
      await expect(executionPromise).rejects.toMatchObject({
        httpStatusCodeNumeric: 400,
        message: 'TELEMETRY_INGEST_PAYLOAD_TOO_LARGE',
        runtimeContextSnapshot: {
          originalHttpStatusCodeNumeric: 413,
        },
      });
    });

    it('debe rechazar si el tamaño real en bytes UTF-8 multibyte supera 64 KiB sin content-length', async () => {
      const multibyteCharCountQuantity =
        Math.floor(MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY / 2) + 1;
      const oversizedUtf8BodyLiteral = 'é'.repeat(multibyteCharCountQuantity);
      expect(oversizedUtf8BodyLiteral.length).toBeLessThan(
        MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY,
      );

      const mockRequest = createMockIngestRequest(oversizedUtf8BodyLiteral);
      const executionPromise = ExtractTelemetryIngestBatch(
        mockRequest,
        DEFAULT_TEST_CORRELATION_IDENTIFIER,
      );

      await expect(executionPromise).rejects.toThrow(ValidationException);
      await expect(executionPromise).rejects.toMatchObject({
        message: 'TELEMETRY_INGEST_PAYLOAD_TOO_LARGE',
        runtimeContextSnapshot: {
          originalHttpStatusCodeNumeric: 413,
        },
      });
    });
  });

  describe('Validación de Sintaxis y Contrato de Entrada (HTTP 400)', () => {
    it('debe rechazar con HTTP 400 si el cuerpo está vacío o contiene solo espacios en blanco', async () => {
      for (const emptyCandidateLiteral of ['', '   \n\t   ']) {
        const mockRequest = createMockIngestRequest(emptyCandidateLiteral);
        const executionPromise = ExtractTelemetryIngestBatch(
          mockRequest,
          DEFAULT_TEST_CORRELATION_IDENTIFIER,
        );

        await expect(executionPromise).rejects.toThrow(ValidationException);
        await expect(executionPromise).rejects.toMatchObject({
          message: 'TELEMETRY_INGEST_EMPTY_BODY',
          runtimeContextSnapshot: {
            originalHttpStatusCodeNumeric: 400,
          },
        });
      }
    });

    it('debe rechazar con HTTP 400 si el cuerpo no posee sintaxis JSON válida', async () => {
      const mockRequest = createMockIngestRequest('{ invalid_json_syntax: true, ');
      const executionPromise = ExtractTelemetryIngestBatch(
        mockRequest,
        DEFAULT_TEST_CORRELATION_IDENTIFIER,
      );

      await expect(executionPromise).rejects.toThrow(ValidationException);
      await expect(executionPromise).rejects.toMatchObject({
        message: 'TELEMETRY_INGEST_MALFORMED_JSON',
        runtimeContextSnapshot: {
          originalHttpStatusCodeNumeric: 400,
        },
      });
    });

    it('debe rechazar si el JSON viola TelemetryIngestRequestSchema o supera 25 señales', async () => {
      const invalidShapeRequest = createMockIngestRequest(JSON.stringify({ invalidField: true }));
      await expect(
        ExtractTelemetryIngestBatch(invalidShapeRequest, DEFAULT_TEST_CORRELATION_IDENTIFIER),
      ).rejects.toMatchObject({
        message: 'TELEMETRY_INGEST_CONTRACT_VIOLATION',
      });

      const excessiveBatchCollection = Array.from(
        { length: MAXIMUM_TELEMETRY_BATCH_SIZE_QUANTITY + 1 },
        (_, indexNumeric) =>
          buildValidSignalSnapshot(DEFAULT_TEST_CORRELATION_IDENTIFIER, indexNumeric + 1),
      );
      const excessiveBatchRequest = createMockIngestRequest(
        JSON.stringify(excessiveBatchCollection),
      );

      await expect(
        ExtractTelemetryIngestBatch(excessiveBatchRequest, DEFAULT_TEST_CORRELATION_IDENTIFIER),
      ).rejects.toThrow(ValidationException);
    });
  });

  describe('Normalización Polimórfica Exitosa', () => {
    it('debe normalizar una señal individual, un arreglo plano y un sobre en un lote congelado', async () => {
      const singleSignal = buildValidSignalSnapshot(DEFAULT_TEST_CORRELATION_IDENTIFIER, 1);
      const singleBatch = await ExtractTelemetryIngestBatch(
        createMockIngestRequest(JSON.stringify(singleSignal)),
        DEFAULT_TEST_CORRELATION_IDENTIFIER,
      );

      expect(singleBatch.signalsCollection).toHaveLength(1);
      expect(Object.isFrozen(singleBatch)).toBe(true);
      expect(Object.isFrozen(singleBatch.signalsCollection)).toBe(true);

      const arrayBatch = await ExtractTelemetryIngestBatch(
        createMockIngestRequest(
          JSON.stringify([
            buildValidSignalSnapshot(DEFAULT_TEST_CORRELATION_IDENTIFIER, 1),
            buildValidSignalSnapshot(DEFAULT_TEST_CORRELATION_IDENTIFIER, 2),
          ]),
        ),
        DEFAULT_TEST_CORRELATION_IDENTIFIER,
      );
      expect(arrayBatch.signalsCollection).toHaveLength(2);

      const envelopeBatch = await ExtractTelemetryIngestBatch(
        createMockIngestRequest(
          JSON.stringify({
            signalsCollection: [buildValidSignalSnapshot(DEFAULT_TEST_CORRELATION_IDENTIFIER, 10)],
          }),
        ),
        ResolveCorrelationIdentifier(),
      );
      expect(envelopeBatch.signalsCollection).toHaveLength(1);
      expect(envelopeBatch.signalsCollection[0]?.contextMetadataSnapshot).toEqual({
        sequenceNumberNumeric: 10,
      });
    });
  });
});
