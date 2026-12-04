/**
 * @file tests/src/test-setup.ts
 * @section Quality Assurance - Jest Global Environment Setup
 * @description Precarga polyfills estándar de plataforma (`TextEncoder`, `TextDecoder`,
 * `crypto` Web Crypto API, `AbortSignal.timeout`, `Response`, `Request`, `Headers`) y alinea
 * `ArrayBuffer` / `Uint8Array` con el realm de Node.js en entornos `jsdom` para garantizar
 * interoperabilidad binaria con `webcrypto.subtle` y `TextEncoder`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & ISO/IEC 25010).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';
import { TextDecoder, TextEncoder } from 'node:util';

const defineGlobalPropertyAction = (propertyNameLiteral: string, propertyValue: unknown): void => {
  Object.defineProperty(globalThis, propertyNameLiteral, {
    value: propertyValue,
    configurable: true,
    writable: true,
  });
};

const createAbortSignalWithTimeoutAction = (timeoutInMillisecondsQuantity: number): AbortSignal => {
  const abortControllerInstance = new AbortController();
  const timeoutTimerReference = setTimeout(
    () => abortControllerInstance.abort(),
    timeoutInMillisecondsQuantity,
  );

  if (
    typeof timeoutTimerReference === 'object' &&
    timeoutTimerReference !== null &&
    'unref' in timeoutTimerReference &&
    typeof timeoutTimerReference.unref === 'function'
  ) {
    timeoutTimerReference.unref();
  }

  return abortControllerInstance.signal;
};

const nodeRealmSampleBytes = new TextEncoder().encode('');
const NodeRealmUint8ArrayConstructor = nodeRealmSampleBytes.constructor;
const NodeRealmArrayBufferConstructor = nodeRealmSampleBytes.buffer.constructor;

if (globalThis.Uint8Array !== NodeRealmUint8ArrayConstructor) {
  defineGlobalPropertyAction('Uint8Array', NodeRealmUint8ArrayConstructor);
}

if (globalThis.ArrayBuffer !== NodeRealmArrayBufferConstructor) {
  defineGlobalPropertyAction('ArrayBuffer', NodeRealmArrayBufferConstructor);
}

if (typeof globalThis.TextEncoder === 'undefined') {
  defineGlobalPropertyAction('TextEncoder', TextEncoder);
}

if (typeof globalThis.TextDecoder === 'undefined') {
  defineGlobalPropertyAction('TextDecoder', TextDecoder);
}

if (typeof globalThis.crypto?.subtle === 'undefined') {
  defineGlobalPropertyAction('crypto', webcrypto);
}

if (
  typeof globalThis.AbortSignal === 'function' &&
  typeof globalThis.AbortSignal.timeout !== 'function'
) {
  Object.defineProperty(globalThis.AbortSignal, 'timeout', {
    value: createAbortSignalWithTimeoutAction,
    configurable: true,
    writable: true,
  });
}

if (typeof globalThis.Response === 'undefined' && typeof Response !== 'undefined') {
  defineGlobalPropertyAction('Response', Response);
}

if (typeof globalThis.Request === 'undefined' && typeof Request !== 'undefined') {
  defineGlobalPropertyAction('Request', Request);
}

if (typeof globalThis.Headers === 'undefined' && typeof Headers !== 'undefined') {
  defineGlobalPropertyAction('Headers', Headers);
}
