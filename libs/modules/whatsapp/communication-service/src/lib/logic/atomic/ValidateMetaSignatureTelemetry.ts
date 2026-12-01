/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/ValidateMetaSignatureTelemetry.ts
 * @section WhatsApp Logic - Signature Audit Telemetry Helper (Atom)
 * @description Átomo encargado de emitir señales SRE estandarizadas durante la
 * validación criptográfica de cabeceras `X-Hub-Signature-256` de Meta.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  type SeverityLevel,
} from '@floripa-dignidade/telemetry';

export const SECURITY_SIGNATURE_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'WHATSAPP_SIGNATURE_VALIDATOR',
);

export type TSignatureAuditEventKey = 'MALFORMED' | 'MISMATCH' | 'VERIFIED' | 'FAULT';

interface ISignatureAuditSpecification {
  readonly severityLevelLiteral: SeverityLevel;
  readonly operationCodeLiteral: OperationCode;
  readonly messageContentLiteral: string;
  readonly semanticIntentTag: string;
}

const SIGNATURE_AUDIT_SPECIFICATIONS: Readonly<
  Record<TSignatureAuditEventKey, ISignatureAuditSpecification>
> = Object.freeze({
  MALFORMED: {
    severityLevelLiteral: 'WARNING',
    operationCodeLiteral: OperationCodeSchema.parse('META_SIGNATURE_HEADER_MALFORMED'),
    messageContentLiteral:
      'Cabecera X-Hub-Signature-256 rechazada por formato hexadecimal SHA-256 inválido.',
    semanticIntentTag: 'SECURITY_CRYPTOGRAPHIC_HEADER_MALFORMED',
  },
  MISMATCH: {
    severityLevelLiteral: 'CRITICAL',
    operationCodeLiteral: OperationCodeSchema.parse('META_SIGNATURE_MISMATCH_DETECTED'),
    messageContentLiteral:
      'ALERTA DE SEGURIDAD: Discrepancia criptográfica detectada en Webhook de Meta.',
    semanticIntentTag: 'SECURITY_CRYPTOGRAPHIC_SIGNATURE_MISMATCH',
  },
  VERIFIED: {
    severityLevelLiteral: 'DEBUG',
    operationCodeLiteral: OperationCodeSchema.parse('META_SIGNATURE_VERIFIED'),
    messageContentLiteral: 'Firma HMAC-SHA256 de webhook Meta verificada nominalmente.',
    semanticIntentTag: 'SECURITY_CRYPTOGRAPHIC_SIGNATURE_VERIFIED',
  },
  FAULT: {
    severityLevelLiteral: 'ERROR',
    operationCodeLiteral: OperationCodeSchema.parse('SIGNATURE_VERIFICATION_FAULT'),
    messageContentLiteral:
      'Fallo técnico inesperado al verificar la integridad criptográfica del webhook.',
    semanticIntentTag: 'SECURITY_CRYPTOGRAPHIC_PROCESS_FAULT',
  },
});

/**
 * Despacha una señal telemétrica de auditoría criptográfica sellada con `Object.freeze`.
 */
export const emitMetaSignatureAuditSignalAction = (
  eventKeyLiteral: TSignatureAuditEventKey,
  correlationIdentifier: CorrelationIdentifier,
  contextMetadataSnapshot?: Readonly<Record<string, unknown>>,
): void => {
  const auditSpecification = SIGNATURE_AUDIT_SPECIFICATIONS[eventKeyLiteral];

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: auditSpecification.severityLevelLiteral,
    moduleIdentifierLiteral: SECURITY_SIGNATURE_MODULE_IDENTIFIER,
    operationCodeLiteral: auditSpecification.operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral: auditSpecification.messageContentLiteral,
    semanticIntentTag: auditSpecification.semanticIntentTag,
    ...(contextMetadataSnapshot !== undefined && {
      contextMetadataSnapshot: Object.freeze({ ...contextMetadataSnapshot }),
    }),
  });
};
