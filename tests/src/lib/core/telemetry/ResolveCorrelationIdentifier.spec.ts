/**
 * @file tests/src/lib/core/telemetry/ResolveCorrelationIdentifier.spec.ts
 * @section Quality Assurance - ResolveCorrelationIdentifier Mirror Specification
 * @description Valida la resolución nominal, normalización de espacios y generación
 * de respaldo UUID v4 del átomo `ResolveCorrelationIdentifier` exportado por
 * `@floripa-dignidade/telemetry`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & ISO/IEC 25010).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';

import {
  type CorrelationIdentifier,
  CorrelationIdentifierSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

describe('ResolveCorrelationIdentifier', () => {
  beforeAll(() => {
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
      });
    }
  });

  it('debe preservar un UUID v4 válido y retornar un CorrelationIdentifier nominal', () => {
    const validUuidLiteral = '550e8400-e29b-41d4-a716-446655440000';
    const resolvedIdentifier = ResolveCorrelationIdentifier(validUuidLiteral);

    expect(resolvedIdentifier).toBe(validUuidLiteral);
    expect(CorrelationIdentifierSchema.safeParse(resolvedIdentifier).success).toBe(true);
  });

  it('debe preservar una instancia ya tipada como CorrelationIdentifier', () => {
    const brandedIdentifier: CorrelationIdentifier = CorrelationIdentifierSchema.parse(
      '123e4567-e89b-42d3-a456-426614174000',
    );
    const resolvedIdentifier = ResolveCorrelationIdentifier(brandedIdentifier);

    expect(resolvedIdentifier).toBe(brandedIdentifier);
  });

  it('debe recortar espacios circundantes en un UUID v4 válido proveniente de cabeceras o query', () => {
    const expectedUuidLiteral = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    const resolvedIdentifier = ResolveCorrelationIdentifier(`  \t${expectedUuidLiteral}\n  `);

    expect(resolvedIdentifier).toBe(expectedUuidLiteral);
    expect(CorrelationIdentifierSchema.safeParse(resolvedIdentifier).success).toBe(true);
  });

  it('debe generar un UUID v4 válido ante entradas undefined o null', () => {
    const fromUndefinedIdentifier = ResolveCorrelationIdentifier(undefined);
    const fromNullIdentifier = ResolveCorrelationIdentifier(null);

    expect(CorrelationIdentifierSchema.safeParse(fromUndefinedIdentifier).success).toBe(true);
    expect(CorrelationIdentifierSchema.safeParse(fromNullIdentifier).success).toBe(true);
    expect(fromUndefinedIdentifier).not.toBe(fromNullIdentifier);
  });

  it('debe generar un UUID v4 válido ante cadenas vacías o solo espacios', () => {
    const fromEmptyStringIdentifier = ResolveCorrelationIdentifier('');
    const fromWhitespaceIdentifier = ResolveCorrelationIdentifier('   \t\n   ');

    expect(CorrelationIdentifierSchema.safeParse(fromEmptyStringIdentifier).success).toBe(true);
    expect(CorrelationIdentifierSchema.safeParse(fromWhitespaceIdentifier).success).toBe(true);
  });

  it('debe generar un UUID v4 válido ante tipos no textuales', () => {
    const nonStringCandidatesCollection: readonly unknown[] = [12345, true, {}, ['uuid']];

    for (const candidateValue of nonStringCandidatesCollection) {
      const resolvedIdentifier = ResolveCorrelationIdentifier(candidateValue);
      expect(CorrelationIdentifierSchema.safeParse(resolvedIdentifier).success).toBe(true);
    }
  });

  it('debe generar un UUID v4 válido ante cadenas malformadas o intentos de inyección', () => {
    const malformedInputsCollection = ['not-a-uuid', '1234-5678', "' OR 1=1 --", '550e8400'];

    for (const malformedLiteral of malformedInputsCollection) {
      const resolvedIdentifier = ResolveCorrelationIdentifier(malformedLiteral);
      expect(resolvedIdentifier).not.toBe(malformedLiteral);
      expect(CorrelationIdentifierSchema.safeParse(resolvedIdentifier).success).toBe(true);
    }
  });
});
