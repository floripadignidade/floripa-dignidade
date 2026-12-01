/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/ProcessNewsletterSubscriptionRequest.ts
 * @section Newsletter Logic - Subscription Request Orchestrator
 * @description Orquestador de negocio para el alta ciudadana al boletín: valida entrada
 * y canal, protege identidad LGPD, persiste de forma idempotente en Supabase, carga
 * diccionarios estáticos y despacha el correo Double Opt-In con enlace clicable.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  GlobalBaseException,
  MapHttpErrorToException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import { MaskCitizenIdentity } from '@floripa-dignidade/shared-utility';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { NewsletterSubscriptionRequestSchema } from '../../schemas/NewsletterSubscriptionRequest.schema';
import { DispatchNewsletterVerification } from './DispatchNewsletterVerification';
import { LoadNewsletterLinguisticDictionary } from './LoadNewsletterLinguisticDictionary';
import { SavePendingSubscriptionToSupabase } from './SavePendingSubscriptionToSupabase';

const ORCHESTRATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'NEWSLETTER_SUBSCRIPTION_ORCHESTRATOR',
);
const ORCHESTRATION_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_SUBSCRIPTION_FLOW');
const SUBSCRIPTION_REQUESTED_OPERATION_CODE = OperationCodeSchema.parse(
  'CITIZEN_SUBSCRIPTION_REQUESTED',
);
const SUBSCRIPTION_FAULT_OPERATION_CODE = OperationCodeSchema.parse(
  'NEWSLETTER_SUBSCRIPTION_ORCHESTRATION_FAULT',
);

const ElectronicMailAddressSchema = z
  .string()
  .trim()
  .email({ message: 'INVALID_ELECTRONIC_MAIL_FORMAT' })
  .transform((emailInputLiteral: string) => emailInputLiteral.toLowerCase());

const validateSubscriptionRequestAction = (
  rawSubscriptionPayloadSnapshot: unknown,
  correlationIdentifier: CorrelationIdentifier,
) => {
  const requestValidationResult = NewsletterSubscriptionRequestSchema.safeParse(
    rawSubscriptionPayloadSnapshot,
  );
  if (!requestValidationResult.success) {
    throw new ValidationException('NEWSLETTER_SUBSCRIPTION_CONTRACT_INVALID', {
      validationIssuesCollection: requestValidationResult.error.flatten(),
      correlationIdentifier,
    });
  }

  const validatedRequest = requestValidationResult.data;
  if (validatedRequest.verificationChannelPreference !== 'ELECTRONIC_MAIL') {
    throw new ValidationException('NEWSLETTER_VERIFICATION_CHANNEL_NOT_SUPPORTED', {
      attemptedChannelLiteral: validatedRequest.verificationChannelPreference,
      correlationIdentifier,
    });
  }

  const emailValidationResult = ElectronicMailAddressSchema.safeParse(
    validatedRequest.communicationIdentifierLiteral,
  );
  if (!emailValidationResult.success) {
    throw new ValidationException('INVALID_EMAIL_FORMAT', {
      validationIssuesCollection: emailValidationResult.error.flatten(),
      correlationIdentifier,
    });
  }

  return {
    validatedRequest,
    normalizedEmailAddressLiteral: emailValidationResult.data,
  };
};

const normalizeSubscriptionOrchestrationError = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return MapHttpErrorToException(500, 'NEWSLETTER_ORCHESTRATION_FAULT', {
    originalErrorLiteral,
    correlationIdentifier,
  });
};

/**
 * Valida, persiste de forma idempotente y despacha la verificación de una suscripción ciudadana.
 */
export const ProcessNewsletterSubscriptionRequest = async (
  rawSubscriptionPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
): Promise<CorrelationIdentifier> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    ORCHESTRATOR_MODULE_IDENTIFIER,
    ORCHESTRATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<CorrelationIdentifier> => {
      let maskedCommunicationIdentifierLiteral = '***@***.***';

      try {
        const { validatedRequest, normalizedEmailAddressLiteral } =
          validateSubscriptionRequestAction(rawSubscriptionPayloadSnapshot, correlationIdentifier);
        const securityVerificationTokenLiteral = crypto.randomUUID();

        const [infrastructureSnapshot, resolvedMaskedIdentityLiteral] = await Promise.all([
          ValidateEnvironmentContract(correlationIdentifier),
          MaskCitizenIdentity({
            rawIdentityLiteral: normalizedEmailAddressLiteral,
            maskingStrategyLiteral: 'ELECTRONIC_MAIL',
          }),
        ]);

        maskedCommunicationIdentifierLiteral = resolvedMaskedIdentityLiteral;

        const persistenceOutcomeLiteral = await SavePendingSubscriptionToSupabase({
          emailAddressLiteral: normalizedEmailAddressLiteral,
          verificationTokenLiteral: securityVerificationTokenLiteral,
          localeIdentifier: validatedRequest.preferredLinguisticLocaleIdentifier,
          correlationIdentifier,
        });

        if (persistenceOutcomeLiteral !== 'ALREADY_ACTIVE') {
          const linguisticDictionarySnapshot = await LoadNewsletterLinguisticDictionary(
            validatedRequest.preferredLinguisticLocaleIdentifier,
            correlationIdentifier,
          );

          await DispatchNewsletterVerification({
            targetIdentifierLiteral: normalizedEmailAddressLiteral,
            targetChannelLiteral: validatedRequest.verificationChannelPreference,
            securityTokenLiteral: securityVerificationTokenLiteral,
            linguisticDictionary: linguisticDictionarySnapshot,
            correlationIdentifier,
            localeIdentifier: validatedRequest.preferredLinguisticLocaleIdentifier,
            siteBaseUrlLiteral: infrastructureSnapshot.NEXT_PUBLIC_SITE_URL,
            infrastructureSecrets: {
              resendApiKeySecret: infrastructureSnapshot.RESEND_API_KEY,
              resendFromEmailLiteral: infrastructureSnapshot.RESEND_FROM_EMAIL,
            },
          });
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: SUBSCRIPTION_REQUESTED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Solicitud de suscripción ciudadana procesada nominalmente.',
          semanticIntentTag: 'NEWSLETTER_CONVERSION_START',
          contextMetadataSnapshot: Object.freeze({
            preferredLocaleIdentifier: validatedRequest.preferredLinguisticLocaleIdentifier,
            citizenMaskLiteral: maskedCommunicationIdentifierLiteral,
            persistenceOutcomeLiteral,
          }),
        });

        return correlationIdentifier;
      } catch (caughtExecutionError: unknown) {
        const normalizedException = normalizeSubscriptionOrchestrationError(
          caughtExecutionError,
          correlationIdentifier,
        );
        const isClientFaultBoolean = normalizedException.httpStatusCodeNumeric < 500;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isClientFaultBoolean ? 'WARNING' : 'CRITICAL',
          moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: SUBSCRIPTION_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Fallo durante el procesamiento de suscripción al boletín.',
          semanticIntentTag: isClientFaultBoolean
            ? 'NEWSLETTER_VALIDATION_WARNING'
            : 'NEWSLETTER_ORCHESTRATION_FAILURE',
          contextMetadataSnapshot: Object.freeze({
            httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
            citizenMaskLiteral: maskedCommunicationIdentifierLiteral,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
