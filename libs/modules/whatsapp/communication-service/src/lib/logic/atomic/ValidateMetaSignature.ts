/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/ValidateMetaSignature.ts
 * @section WhatsApp Logic - Meta Cryptographic Signature Orchestrator
 * @description Orquestador isomórfico encargado de autenticar la cabecera
 * `X-Hub-Signature-256` de Meta mediante validación Zod, parseo SHA-256 y verificación
 * HMAC-SHA256 sobre bytes crudos con Web Crypto API (`subtle.verify`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { MapHttpErrorToException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ParseMetaSignatureHeader } from './ParseMetaSignatureHeader';
import {
  type IValidatedMetaSignatureData,
  type IValidateMetaSignatureParameters,
  ValidateMetaSignatureSchema,
} from './schemas/ValidateMetaSignature.schema';
import {
  emitMetaSignatureAuditSignalAction,
  SECURITY_SIGNATURE_MODULE_IDENTIFIER,
} from './ValidateMetaSignatureTelemetry';
import { type TRawHmacPayloadSource, VerifyHmacSha256Signature } from './VerifyHmacSha256Signature';

const VALIDATION_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_META_SIGNATURE_VALIDATION',
);

const resolveRawPayloadSource = (
  validatedData: IValidatedMetaSignatureData,
): TRawHmacPayloadSource => {
  if (validatedData.rawRequestBodyBytes !== undefined) {
    return validatedData.rawRequestBodyBytes;
  }

  return validatedData.rawRequestBodyLiteral ?? '';
};

const verifySignatureAgainstSecretAction = async (
  validatedData: IValidatedMetaSignatureData,
  digestBytes: Uint8Array,
  correlationIdentifier: CorrelationIdentifier,
): Promise<boolean> => {
  const rawPayloadSource = resolveRawPayloadSource(validatedData);
  const resolvedAppSecretLiteral =
    validatedData.appSecretOverride ??
    (await ValidateEnvironmentContract(correlationIdentifier)).WHATSAPP_APP_SECRET;

  const isIdentityMatchBoolean = await VerifyHmacSha256Signature(
    rawPayloadSource,
    resolvedAppSecretLiteral,
    digestBytes,
  );

  if (!isIdentityMatchBoolean) {
    emitMetaSignatureAuditSignalAction('MISMATCH', correlationIdentifier, {
      threatLevelLiteral: 'HIGH',
      isUsingSecretOverrideBoolean: validatedData.appSecretOverride !== undefined,
    });
    return false;
  }

  emitMetaSignatureAuditSignalAction('VERIFIED', correlationIdentifier);
  return true;
};

/**
 * Verifica la autenticidad criptográfica de un webhook entrante de Meta (`X-Hub-Signature-256`).
 *
 * @param parametersSnapshot - Payload crudo (texto o binario), cabecera de firma y opciones multi-app.
 * @returns {Promise<boolean>} Verdadero si la firma HMAC-SHA256 coincide en tiempo constante.
 */
export const ValidateMetaSignature = async (
  parametersSnapshot: IValidateMetaSignatureParameters,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    SECURITY_SIGNATURE_MODULE_IDENTIFIER,
    VALIDATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const validationResult = ValidateMetaSignatureSchema.safeParse(parametersSnapshot);

      if (!validationResult.success) {
        const validationException = new ValidationException('CONTRATO_DE_FIRMA_WHATSAPP_VIOLADO', {
          issuesCollection: validationResult.error.flatten(),
          correlationIdentifier,
        });
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      const validatedData = validationResult.data;
      const parsedHeaderSnapshot = ParseMetaSignatureHeader(
        validatedData.xHubSignatureHeaderLiteral,
      );

      if (!parsedHeaderSnapshot.isHeaderFormatValidBoolean || !parsedHeaderSnapshot.digestBytes) {
        emitMetaSignatureAuditSignalAction('MALFORMED', correlationIdentifier, {
          headerLengthQuantity: validatedData.xHubSignatureHeaderLiteral.length,
        });
        return false;
      }

      try {
        return await verifySignatureAgainstSecretAction(
          validatedData,
          parsedHeaderSnapshot.digestBytes,
          correlationIdentifier,
        );
      } catch (caughtExecutionError: unknown) {
        const errorDescriptionLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        const normalizedException = MapHttpErrorToException(
          500,
          'META_SIGNATURE_VERIFICATION_FAULT',
          { originalErrorLiteral: errorDescriptionLiteral, correlationIdentifier },
        );

        ReportForensicException(normalizedException, correlationIdentifier);
        emitMetaSignatureAuditSignalAction('FAULT', correlationIdentifier, {
          errorTraceLiteral: errorDescriptionLiteral,
        });

        return false;
      }
    },
  );
};
