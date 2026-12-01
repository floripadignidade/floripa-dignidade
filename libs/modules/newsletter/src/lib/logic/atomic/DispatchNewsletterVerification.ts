/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/DispatchNewsletterVerification.ts
 * @section Newsletter Logic - Verification Notification Dispatcher
 * @description Valida canal y destinatario, construye el enlace clicable hacia
 * `/api/newsletter/confirm` en el correo HTML Double Opt-In y despacha vía
 * `@floripa-dignidade/resend-provider` propagando `correlationIdentifier` bajo LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  GlobalBaseException,
  MapHttpErrorToException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import { SendTransactionalEmail } from '@floripa-dignidade/resend-provider';
import { MaskCitizenIdentity } from '@floripa-dignidade/shared-utility';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { GenerateDoubleOptInEmailHtml } from './GenerateDoubleOptInEmailHtml';
import {
  DispatchVerificationParametersSchema,
  type IDispatchVerificationParameters,
} from './schemas/DispatchNewsletterVerification.schema';

export type { IDispatchVerificationParameters };

const DISPATCH_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('NEWSLETTER_DISPATCH_ATOM');
const DISPATCH_TRACE_OPERATION_CODE = OperationCodeSchema.parse('DISPATCH_NEWSLETTER_VERIFICATION');
const VERIFICATION_EMAIL_SENT_OPERATION_CODE = OperationCodeSchema.parse('VERIFICATION_EMAIL_SENT');
const DISPATCH_CONTRACT_VIOLATION_OPERATION_CODE = OperationCodeSchema.parse(
  'VERIFICATION_DISPATCH_CONTRACT_VIOLATION',
);
const DISPATCH_FAILURE_OPERATION_CODE = OperationCodeSchema.parse('VERIFICATION_DISPATCH_FAILURE');

const ElectronicMailTargetSchema = z
  .string()
  .trim()
  .email({ message: 'INVALID_RECIPIENT_EMAIL_FORMAT' })
  .transform((emailInputLiteral: string) => emailInputLiteral.toLowerCase());

const validateDispatchInputAction = (
  parametersSnapshot: IDispatchVerificationParameters,
  correlationIdentifier: CorrelationIdentifier,
) => {
  const parametersResult = DispatchVerificationParametersSchema.safeParse(parametersSnapshot);
  if (!parametersResult.success) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: DISPATCH_MODULE_IDENTIFIER,
      operationCodeLiteral: DISPATCH_CONTRACT_VIOLATION_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Parámetros de despacho rechazados por violación de contrato.',
      semanticIntentTag: 'NEWSLETTER_DISPATCH_CONTRACT_VIOLATION',
      contextMetadataSnapshot: Object.freeze({
        validationIssuesCollection: parametersResult.error.flatten(),
      }),
    });
    throw new ValidationException('CONTRATO_DESPACHO_VERIFICACION_INVALIDO', {
      validationIssuesCollection: parametersResult.error.flatten(),
      correlationIdentifier,
    });
  }

  const validated = parametersResult.data;
  if (validated.targetChannelLiteral !== 'ELECTRONIC_MAIL') {
    throw new ValidationException('NEWSLETTER_VERIFICATION_CHANNEL_NOT_SUPPORTED', {
      targetChannelLiteral: validated.targetChannelLiteral,
      correlationIdentifier,
    });
  }

  const emailResult = ElectronicMailTargetSchema.safeParse(validated.targetIdentifierLiteral);
  if (!emailResult.success) {
    throw new ValidationException('INVALID_EMAIL_FORMAT', {
      validationIssuesCollection: emailResult.error.flatten(),
      correlationIdentifier,
    });
  }

  return { validated, normalizedRecipientEmailLiteral: emailResult.data };
};

const buildConfirmationUrlAction = (
  siteBaseUrlLiteral: string | undefined,
  securityTokenLiteral: string,
  localeIdentifier: string | undefined,
): string => {
  const baseUrlLiteral = (siteBaseUrlLiteral ?? 'https://floripa-dignidade.org')
    .trim()
    .replace(/\/+$/, '');
  const localeQuerySegmentLiteral =
    localeIdentifier !== undefined ? `&locale=${encodeURIComponent(localeIdentifier)}` : '';

  return (
    `${baseUrlLiteral}/api/newsletter/confirm?token=` +
    `${encodeURIComponent(securityTokenLiteral)}${localeQuerySegmentLiteral}`
  );
};

/**
 * Despacha la notificación de verificación Double Opt-In con enlace clicable por correo.
 */
export const DispatchNewsletterVerification = async (
  parametersSnapshot: IDispatchVerificationParameters,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );
  const { validated, normalizedRecipientEmailLiteral } = validateDispatchInputAction(
    parametersSnapshot,
    correlationIdentifier,
  );

  return await TraceExecutionTime(
    DISPATCH_MODULE_IDENTIFIER,
    DISPATCH_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      const maskedRecipientLiteral = await MaskCitizenIdentity({
        rawIdentityLiteral: normalizedRecipientEmailLiteral,
        maskingStrategyLiteral: 'ELECTRONIC_MAIL',
      });

      try {
        const confirmationUrlLiteral = buildConfirmationUrlAction(
          validated.siteBaseUrlLiteral,
          validated.securityTokenLiteral,
          validated.localeIdentifier,
        );
        const emailHtmlContentLiteral = GenerateDoubleOptInEmailHtml(
          validated.linguisticDictionary,
          validated.securityTokenLiteral,
          correlationIdentifier,
          confirmationUrlLiteral,
        );

        const resendMessageIdentifier = await SendTransactionalEmail(
          {
            securityApiKeySecret: validated.infrastructureSecrets.resendApiKeySecret,
            defaultFromAddressLiteral: validated.infrastructureSecrets.resendFromEmailLiteral,
          },
          {
            targetRecipientAddressLiteral: normalizedRecipientEmailLiteral,
            emailSubjectLiteral: validated.linguisticDictionary.email.confirmationSubjectLiteral,
            emailHtmlContentLiteral,
            trackingCategoryIdentifier: 'NEWSLETTER_VERIFICATION',
          },
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: DISPATCH_MODULE_IDENTIFIER,
          operationCodeLiteral: VERIFICATION_EMAIL_SENT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Correo de verificación Double Opt-In despachado exitosamente.',
          semanticIntentTag: 'NEWSLETTER_VERIFICATION_DISPATCHED',
          contextMetadataSnapshot: Object.freeze({
            targetChannelLiteral: validated.targetChannelLiteral,
            maskedRecipientLiteral,
            resendMessageIdentifier,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        const errorDescriptionLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: DISPATCH_MODULE_IDENTIFIER,
          operationCodeLiteral: DISPATCH_FAILURE_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Fallo crítico al despachar correo de verificación del boletín ciudadano.',
          semanticIntentTag: 'EMAIL_TRANSMISSION_FAILURE',
          contextMetadataSnapshot: Object.freeze({
            maskedRecipientLiteral,
            errorTraceLiteral: errorDescriptionLiteral,
          }),
        });

        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        throw MapHttpErrorToException(500, 'FALLO_DESPACHO_VERIFICACION_BOLETIN', {
          originalErrorLiteral: errorDescriptionLiteral,
          correlationIdentifier,
        });
      }
    },
  );
};
