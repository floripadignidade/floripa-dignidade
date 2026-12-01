/**
 * @file libs/shared/utility/src/storage/logic/TransformToSovereignBinary.ts
 * @section Storage Logic - Standard Binary Buffer Transformer
 * @description Átomo de lógica pura encargado de homogeneizar fuentes binarias
 * (`Blob`, `ArrayBuffer`, `Uint8Array`) en una vista `Uint8Array` isomórfica
 * sin depender de `Buffer` de Node.js.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad y Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';

/**
 * @name THeterogeneousBinarySourceData
 * @description Unión de fuentes binarias Web/Node soportadas por el transformador.
 */
export type THeterogeneousBinarySourceData = Blob | Uint8Array | ArrayBuffer;

/**
 * Transforma una referencia binaria en una vista `Uint8Array` estandarizada.
 *
 * @param heterogeneousBinarySourceData - Fuente binaria (`Blob`, `ArrayBuffer` o `Uint8Array`).
 * @returns {Promise<Uint8Array>} Vista binaria `Uint8Array` lista para despacho HTTP.
 * @throws {ValidationException} Si el dato suministrado no corresponde a un tipo binario soportado.
 */
export const TransformToStandardBinaryBuffer = async (
  heterogeneousBinarySourceData: THeterogeneousBinarySourceData,
): Promise<Uint8Array> => {
  if (heterogeneousBinarySourceData instanceof Blob) {
    const rawArrayBufferSnapshot = await heterogeneousBinarySourceData.arrayBuffer();
    return new Uint8Array(rawArrayBufferSnapshot);
  }

  if (heterogeneousBinarySourceData instanceof ArrayBuffer) {
    return new Uint8Array(heterogeneousBinarySourceData);
  }

  if (heterogeneousBinarySourceData instanceof Uint8Array) {
    return heterogeneousBinarySourceData;
  }

  const identifiedTypeNameLiteral = Object.prototype.toString.call(heterogeneousBinarySourceData);

  throw new ValidationException('FORMATO_DE_FUENTE_BINARIA_INCOMPATIBLE', {
    identifiedTypeNameLiteral,
    resolutionHintLiteral:
      'La fuente suministrada debe ser una instancia válida de Blob, ArrayBuffer o Uint8Array.',
  });
};

/**
 * @deprecated Utilizar `TransformToStandardBinaryBuffer` bajo el estándar OEDP-V18.1.
 */
export const TransformToSovereignBinary = TransformToStandardBinaryBuffer;
