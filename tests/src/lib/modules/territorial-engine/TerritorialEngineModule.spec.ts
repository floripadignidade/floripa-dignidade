/**
 * @file tests/src/lib/modules/territorial-engine/TerritorialEngineModule.spec.ts
 * @section Quality Assurance - Territorial Engine Mirror Specification
 * @description Valida diccionarios localizados, sanitización toponímica NFD (incluyendo
 * espacios vacíos), reutilización de `TerritorialTechnicalIdentifierSchema` y cotas SQL,
 * mapeo hacia `territorial_master_data`, estrategia Process-or-Skip, upsert PostgREST con
 * `?on_conflict=ibge_id` y preservación de `GlobalBaseException` sin doble reporte.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  AssembleTerritorialEntity,
  MapTerritoryToCloudLedger,
  ProcessTerritorialBatch,
  ResolveTerritorialDictionary,
  SanitizeTerritoryName,
  SyncFlorianopolisTerritorialData,
  TERRITORIAL_ENGINE_VERSION,
  TerritorialEntitySchema,
  TerritorialTechnicalIdentifierSchema,
} from '@floripa-dignidade/territorial-engine';

const mockValidateEnvironmentContractAction = jest.fn();

jest.mock('@floripa-dignidade/environment-validator', () => ({
  ValidateEnvironmentContract: (...argsCollection: unknown[]) =>
    mockValidateEnvironmentContractAction(...argsCollection),
}));

const SAMPLE_CORRELATION_UUID = '44444444-4444-4444-8444-444444444444';

describe('@floripa-dignidade/territorial-engine', () => {
  const originalFetchReference = globalThis.fetch;

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    mockValidateEnvironmentContractAction.mockResolvedValue({
      SUPABASE_URL: 'https://example.supabase.co/',
      SUPABASE_SERVICE_ROLE_KEY: 's'.repeat(60),
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetchReference;
    mockValidateEnvironmentContractAction.mockReset();
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe exponer la versión canónica 1.2.1 y diccionarios localizados con respaldo a pt-BR', () => {
    expect(TERRITORIAL_ENGINE_VERSION).toBe('1.2.1');
    expect(ResolveTerritorialDictionary('es-ES').logs.SYNC_NOMINAL).toContain('Sincronización');
    expect(ResolveTerritorialDictionary('en-US').logs.SYNC_NOMINAL).toContain('Territorial');
    expect(ResolveTerritorialDictionary('fr-FR').logs.SYNC_NOMINAL).toContain('Sincronização');
  });

  it('debe sanitizar toponimias NFD y proteger entradas vacías o solo espacios', () => {
    expect(SanitizeTerritoryName('Florianópolis')).toBe('FLORIANOPOLIS');
    expect(SanitizeTerritoryName('  Tapera  ')).toBe('TAPERA');
    expect(SanitizeTerritoryName('   ')).toBe('TERRITORIO_DESCONOCIDO');
    expect(SanitizeTerritoryName('')).toBe('TERRITORIO_DESCONOCIDO');
  });

  it('debe validar cotas SQL (32/160), ensamblar entidad congelada y mapear a territorial_master_data', () => {
    expect(() =>
      TerritorialEntitySchema.parse({
        territorialTechnicalIdentifier: '4'.repeat(33),
        parentTerritoryIdentifier: null,
        officialTerritoryNameLiteral: 'CENTRO',
        administrativeHierarchyLevel: 'DISTRICT',
        lastSynchronizationTimestampISO: '2026-11-30T12:00:00.000Z',
      }),
    ).toThrow();

    const entitySnapshot = AssembleTerritorialEntity(
      {
        technicalIdentifierLiteral: '420540705',
        parentTerritoryIdentifierLiteral: '4205407',
        officialTerritoryNameLiteral: 'CENTRO',
        administrativeHierarchyLevelLiteral: 'DISTRICT',
      },
      SAMPLE_CORRELATION_UUID,
    );

    expect(Object.isFrozen(entitySnapshot)).toBe(true);
    expect(entitySnapshot.lastSynchronizationTimestampISO).toBeTruthy();

    const ledgerRecord = MapTerritoryToCloudLedger(entitySnapshot);
    expect(Object.isFrozen(ledgerRecord)).toBe(true);
    expect(ledgerRecord.ibge_id).toBe('420540705');
    expect(ledgerRecord.name_literal).toBe('CENTRO');
    expect(ledgerRecord.hierarchy_level).toBe('DISTRICT');
    expect(ledgerRecord.last_sync_at).toBe(entitySnapshot.lastSynchronizationTimestampISO);
  });

  it('debe aislar distritos corruptos con Process-or-Skip y conservar los válidos', () => {
    const parentId = TerritorialTechnicalIdentifierSchema.parse('4205407');
    const batchResult = ProcessTerritorialBatch(
      [
        {
          id: 420540705,
          nome: 'Ingleses do Rio Vermelho',
          municipio: {
            id: 4205407,
            nome: 'Florianópolis',
            UF: { id: 42, sigla: 'SC', nome: 'Santa Catarina' },
          },
        },
        {
          id: 1,
          nome: 'A',
          municipio: {
            id: 4205407,
            nome: 'Florianópolis',
            UF: { id: 42, sigla: 'SC', nome: 'Santa Catarina' },
          },
        },
      ] as unknown as Parameters<typeof ProcessTerritorialBatch>[0],
      parentId,
      SAMPLE_CORRELATION_UUID,
      'es-ES',
    );

    expect(batchResult.normalizedEntitiesCollection).toHaveLength(1);
    expect(batchResult.failedRecordsCountQuantity).toBe(1);
    expect(batchResult.normalizedEntitiesCollection[0]?.officialTerritoryNameLiteral).toBe(
      'INGLESES DO RIO VERMELHO',
    );
  });

  it('debe ejecutar SyncFlorianopolisTerritorialData con upsert ?on_conflict=ibge_id y cabecera de correlación', async () => {
    const fetchMockAction = jest.fn(async (requestUrlLiteral: string | URL | Request) => {
      const targetUrlLiteral = String(requestUrlLiteral);
      if (targetUrlLiteral.includes('servicodados.ibge.gov.br')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 420540705,
              nome: 'São João do Rio Vermelho',
              municipio: {
                id: 4205407,
                nome: 'Florianópolis',
                UF: { id: 42, sigla: 'SC', nome: 'Santa Catarina' },
              },
            },
          ],
        } as unknown as Response;
      }

      return { ok: true, status: 201, statusText: 'Created' } as unknown as Response;
    });
    globalThis.fetch = fetchMockAction as unknown as typeof fetch;

    await SyncFlorianopolisTerritorialData(SAMPLE_CORRELATION_UUID, 'pt-BR');

    expect(fetchMockAction).toHaveBeenCalledTimes(2);
    const [upsertUrlLiteral, upsertRequestInit] = fetchMockAction.mock.calls[1] as unknown as [
      string,
      RequestInit,
    ];
    expect(upsertUrlLiteral).toBe(
      'https://example.supabase.co/rest/v1/territorial_master_data?on_conflict=ibge_id',
    );
    const headersRecord = upsertRequestInit.headers as Record<string, string>;
    expect(headersRecord['Prefer']).toBe('return=minimal, resolution=merge-duplicates');
    expect(headersRecord['X-Floripa-Correlation-ID']).toBe(SAMPLE_CORRELATION_UUID);
  });

  it('debe preservar GlobalBaseException y su código HTTP cuando falla la API del IBGE', async () => {
    const fetchMockAction = jest.fn(
      async () =>
        ({
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
        }) as unknown as Response,
    );
    globalThis.fetch = fetchMockAction as unknown as typeof fetch;

    let capturedError: unknown;
    try {
      await SyncFlorianopolisTerritorialData(SAMPLE_CORRELATION_UUID, 'es-ES');
    } catch (caughtError: unknown) {
      capturedError = caughtError;
    }

    expect(capturedError).toBeInstanceOf(GlobalBaseException);
    const baseException = capturedError as GlobalBaseException;
    expect(baseException.operationalErrorCodeLiteral).not.toBe(
      'COLAPSO_EN_PIPELINE_DE_SINCRONIZACION_TERRITORIAL',
    );
    expect(baseException.runtimeContextSnapshot['originalHttpStatusCodeNumeric']).toBe(503);
    expect(() =>
      AssembleTerritorialEntity(
        {
          technicalIdentifierLiteral: '12',
          parentTerritoryIdentifierLiteral: null,
          officialTerritoryNameLiteral: 'X',
          administrativeHierarchyLevelLiteral: 'DISTRICT',
        },
        SAMPLE_CORRELATION_UUID,
      ),
    ).toThrow(ValidationException);
  });
});
