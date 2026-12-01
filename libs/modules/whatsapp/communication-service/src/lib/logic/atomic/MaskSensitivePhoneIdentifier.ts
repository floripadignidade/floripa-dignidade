/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/MaskSensitivePhoneIdentifier.ts
 * @section WhatsApp Logic - Sensitive Phone Identifier Masker (Atom)
 * @description Átomo de privacidad LGPD encargado de enmascarar números telefónicos
 * E.164 antes de emitir trazas telemétricas o registros operativos, conservando
 * únicamente el prefijo internacional y los dos últimos dígitos de referencia.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Aplica una máscara opaca sobre un identificador telefónico E.164 o BSUID.
 *
 * @param phoneIdentifierLiteral - Número telefónico E.164 o identificador opaco de destinatario.
 * @returns {string} Identificador enmascarado seguro para telemetría SRE.
 */
export const MaskSensitivePhoneIdentifier = (phoneIdentifierLiteral: string): string => {
  const trimmedIdentifierLiteral =
    typeof phoneIdentifierLiteral === 'string' ? phoneIdentifierLiteral.trim() : '';

  if (trimmedIdentifierLiteral.length < 5 || trimmedIdentifierLiteral === 'ANONYMOUS_RECIPIENT') {
    return trimmedIdentifierLiteral === 'ANONYMOUS_RECIPIENT'
      ? 'ANONYMOUS_RECIPIENT'
      : 'PROTECTED_IDENTITY';
  }

  const prefixSnapshotLiteral = trimmedIdentifierLiteral.substring(0, 4);
  const suffixSnapshotLiteral = trimmedIdentifierLiteral.slice(-2);

  return `${prefixSnapshotLiteral}****${suffixSnapshotLiteral}`;
};
