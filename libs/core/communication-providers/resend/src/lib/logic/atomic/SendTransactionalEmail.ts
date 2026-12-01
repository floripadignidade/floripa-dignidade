/**
 * @file libs/core/communication-providers/resend/src/lib/logic/atomic/SendTransactionalEmail.ts
 * @section Resend Provider - Atomic Email Transmission (Atom)
 * @description Ejecuta el despacho físico de correos electrónicos transaccionales utilizando el
 * SDK oficial de Resend. Valida credenciales y carga útil con Zod, protege la privacidad
 * ciudadana bajo la LGPD ofuscando la dirección destino en telemetría y garantiza timeout SRE
 * explícito con trazabilidad conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Resend } from 'resend';

import { InternalSystemException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  type IResendConfiguration,
  type ITransactionalEmailPayload,
  ResendConfigurationSchema,
  TransactionalEmailPayloadSchema,
} from '../../schemas/ResendEmail.schema';

const RESEND_PROVIDER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'RESEND_COMMUNICATION_PROVIDER',
);

const EMAIL_TRANSMISSION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EMAIL_TRANSMISSION_OPERATION',
);

const INVALID_CONFIGURATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INVALID_RESEND_CONFIGURATION',
);

const EMAIL_DISPATCH_SUCCESS_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('EMAIL_DISPATCH_SUCCESS');

const RESEND_COMMUNICATION_FAILURE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'RESEND_API_COMMUNICATION_FAILURE',
);

const RESEND_EMAIL_SEND_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

interface IResendEmailSendResponse {
  readonly data: { readonly id: string } | null;
  readonly error: { readonly message?: string } | null;
}

/**
 * Ofusca una dirección de correo electrónico para auditoría sin exponer PII (LGPD).
 *
 * @param emailAddressLiteral - Correo electrónico de destino original.
 * @returns {string} Dirección ofuscada segura para telemetría (ej: j***o@dominio.com).
 */
const maskEmailAddressLiteral = (emailAddressLiteral: string): string => {
  const emailSegmentsCollection = emailAddressLiteral.split('@');
  if (emailSegmentsCollection.length !== 2) {
    return '***@***.***';
  }

  const localPartLiteral = emailSegmentsCollection[0] ?? '';
  const domainPartLiteral = emailSegmentsCollection[1] ?? '';

  if (localPartLiteral.length <= 2) {
    return `***@${domainPartLiteral}`;
  }

  const firstCharacterLiteral = localPartLiteral.charAt(0);
  const lastCharacterLiteral = localPartLiteral.charAt(localPartLiteral.length - 1);

  return `${firstCharacterLiteral}***${lastCharacterLiteral}@${domainPartLiteral}`;
};

const validateConfigurationOrThrowAction = (
  providerConfigurationSnapshot: IResendConfiguration,
  correlationIdentifier: CorrelationIdentifier,
): IResendConfiguration => {
  const configurationValidationResult = ResendConfigurationSchema.safeParse(
    providerConfigurationSnapshot,
  );

  if (configurationValidationResult.success) {
    return configurationValidationResult.data;
  }

  const invalidConfigurationFieldsCollection = Object.keys(
    configurationValidationResult.error.flatten().fieldErrors,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: RESEND_PROVIDER_MODULE_IDENTIFIER,
    operationCodeLiteral: INVALID_CONFIGURATION_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Despacho de correo abortado: la configuración del proveedor Resend incumple el contrato.',
    semanticIntentTag: 'EMAIL_CONFIGURATION_CONTRACT_VIOLATION',
    contextMetadataSnapshot: Object.freeze({
      invalidConfigurationFieldsCollection,
    }),
  });

  throw new ValidationException('CONFIGURACION_PROVEEDOR_RESEND_INVALIDA', {
    invalidConfigurationFieldsCollection,
    correlationIdentifier,
  });
};

const executeEmailSendWithTimeoutAction = async (
  resendClientInstance: Resend,
  validatedConfiguration: IResendConfiguration,
  validatedPayload: ITransactionalEmailPayload,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IResendEmailSendResponse> => {
  let sendTimeoutIdentifier: ReturnType<typeof setTimeout> | undefined;

  const timeoutGuardPromise = new Promise<never>((_, rejectAction) => {
    sendTimeoutIdentifier = setTimeout(() => {
      rejectAction(
        new Error(
          `RESEND_EMAIL_SEND_TIMEOUT_EXCEEDED_${RESEND_EMAIL_SEND_TIMEOUT_IN_MILLISECONDS_QUANTITY}_MS`,
        ),
      );
    }, RESEND_EMAIL_SEND_TIMEOUT_IN_MILLISECONDS_QUANTITY);
  });

  try {
    return await Promise.race([
      resendClientInstance.emails.send({
        from: validatedConfiguration.defaultFromAddressLiteral,
        to: validatedPayload.targetRecipientAddressLiteral,
        subject: validatedPayload.emailSubjectLiteral,
        html: validatedPayload.emailHtmlContentLiteral,
        tags: [
          { name: 'correlation_identifier', value: correlationIdentifier },
          { name: 'tracking_category', value: validatedPayload.trackingCategoryIdentifier },
        ],
      }),
      timeoutGuardPromise,
    ]);
  } finally {
    if (sendTimeoutIdentifier !== undefined) {
      clearTimeout(sendTimeoutIdentifier);
    }
  }
};

/**
 * Ejecuta el envío de un correo transaccional enlazando la traza digital institucional.
 *
 * @param providerConfigurationSnapshot - Configuración técnica del proveedor con clave de API y remitente.
 * @param unvalidatedEmailPayloadSnapshot - Datos crudos del correo (destinatario, asunto, contenido HTML).
 * @param correlationIdentifierFallback - Identificador de correlación opcional para trazabilidad forense.
 * @returns {Promise<string>} Identificador único de mensaje generado por Resend o señal de éxito.
 * @throws {ValidationException} Si la configuración o el payload no cumplen los contratos Zod.
 * @throws {InternalSystemException} Si el servicio externo Resend rechaza o agota el tiempo de transmisión.
 */
export const SendTransactionalEmail = async (
  providerConfigurationSnapshot: IResendConfiguration,
  unvalidatedEmailPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
): Promise<string> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const validatedConfiguration = validateConfigurationOrThrowAction(
    providerConfigurationSnapshot,
    correlationIdentifier,
  );

  return await TraceExecutionTime(
    RESEND_PROVIDER_MODULE_IDENTIFIER,
    EMAIL_TRANSMISSION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<string> => {
      const payloadValidationResult = TransactionalEmailPayloadSchema.safeParse(
        unvalidatedEmailPayloadSnapshot,
      );

      if (!payloadValidationResult.success) {
        throw new ValidationException('CONTRATO_CARGA_UTIL_CORREO_INVALIDO', {
          validationIssuesCollection: payloadValidationResult.error.flatten(),
          correlationIdentifier,
        });
      }

      const validatedPayload = payloadValidationResult.data;
      const maskedRecipientLiteral = maskEmailAddressLiteral(
        validatedPayload.targetRecipientAddressLiteral,
      );
      const resendClientInstance = new Resend(validatedConfiguration.securityApiKeySecret);

      try {
        const { data: transmissionDataSnapshot, error: transmissionErrorSignalSnapshot } =
          await executeEmailSendWithTimeoutAction(
            resendClientInstance,
            validatedConfiguration,
            validatedPayload,
            correlationIdentifier,
          );

        if (transmissionErrorSignalSnapshot) {
          throw new Error(
            transmissionErrorSignalSnapshot.message ?? 'ERROR_DESCONOCIDO_PROVEEDOR_RESEND',
          );
        }

        const generatedMessageIdentifier = transmissionDataSnapshot?.id || 'SUCCESS_SIGNAL';

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: RESEND_PROVIDER_MODULE_IDENTIFIER,
          operationCodeLiteral: EMAIL_DISPATCH_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Correo transaccional despachado exitosamente hacia el destinatario.',
          semanticIntentTag: 'EMAIL_TRANSMISSION_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            resendMessageIdentifier: generatedMessageIdentifier,
            recipientMaskLiteral: maskedRecipientLiteral,
            trackingCategoryIdentifier: validatedPayload.trackingCategoryIdentifier,
          }),
        });

        return generatedMessageIdentifier;
      } catch (caughtExecutionError: unknown) {
        const errorDescriptionLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: RESEND_PROVIDER_MODULE_IDENTIFIER,
          operationCodeLiteral: RESEND_COMMUNICATION_FAILURE_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: `Fallo crítico en el enlace con el proveedor Resend: ${errorDescriptionLiteral}`,
          semanticIntentTag: 'EMAIL_TRANSMISSION_FAILURE',
          contextMetadataSnapshot: Object.freeze({
            recipientMaskLiteral: maskedRecipientLiteral,
            errorTraceLiteral: errorDescriptionLiteral,
          }),
        });

        throw new InternalSystemException('FALLO_DE_TRANSMISION_EXTERNA', {
          originalProviderErrorLiteral: errorDescriptionLiteral,
          correlationIdentifier,
        });
      }
    },
  );
};
