/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/SavePendingSubscriptionToSupabase.ts
 * @section Newsletter Logic - Pending Subscription Persistence Orchestrator
 * @description Orquesta la validación de contrato de entrada, protección LGPD
 * (enmascaramiento de correo en telemetría), resolución de credenciales mediante
 * `ValidateEnvironmentContract`, persistencia idempotente en Supabase PostgREST y
 * emisión de trazas conformes a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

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
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { InsertPendingSubscriberRecord } from './InsertPendingSubscriberRecord';
import type { TPendingSubscriptionOutcome } from './ResolveExistingSubscriberConflict';
import {
  type ISavePendingSubscriptionParameters,
  SavePendingSubscriptionParametersSchema,
} from './schemas/SavePendingSubscription.schema';

export type { ISavePendingSubscriptionParameters };

const PERSISTENCE_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'NEWSLETTER_CLOUD_PERSISTENCE_ATOM',
);
const INSERTION_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_CLOUD_LEDGER_INSERTION');
const INSERTION_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('CLOUD_INSERTION_NOMINAL');
const INSERTION_FAULT_OPERATION_CODE = OperationCodeSchema.parse('CLOUD_PERSISTENCE_FAULT');
const VALIDATION_FAILURE_OPERATION_CODE = OperationCodeSchema.parse(
  'PENDING_SUBSCRIPTION_CONTRACT_VIOLATION',
);

/**
 * Valida, protege bajo LGPD y persiste un registro de suscripción pendiente en Supabase.
 */
export const SavePendingSubscriptionToSupabase = async (
  parametersSnapshot: ISavePendingSubscriptionParameters,
): Promise<TPendingSubscriptionOutcome> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );
  const parametersValidationResult =
    SavePendingSubscriptionParametersSchema.safeParse(parametersSnapshot);

  if (!parametersValidationResult.success) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: PERSISTENCE_MODULE_IDENTIFIER,
      operationCodeLiteral: VALIDATION_FAILURE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Solicitud de persistencia de suscripción rechazada por violación de contrato.',
      semanticIntentTag: 'NEWSLETTER_PERSISTENCE_CONTRACT_VIOLATION',
      contextMetadataSnapshot: Object.freeze({
        validationIssuesCollection: parametersValidationResult.error.flatten(),
      }),
    });

    throw new ValidationException('CONTRATO_PERSISTENCIA_SUSCRIPCION_INVALIDO', {
      validationIssuesCollection: parametersValidationResult.error.flatten(),
      correlationIdentifier,
    });
  }

  const validatedParameters = parametersValidationResult.data;

  return await TraceExecutionTime(
    PERSISTENCE_MODULE_IDENTIFIER,
    INSERTION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<TPendingSubscriptionOutcome> => {
      const maskedCitizenIdentityLiteral = await MaskCitizenIdentity({
        rawIdentityLiteral: validatedParameters.emailAddressLiteral,
        maskingStrategyLiteral: 'ELECTRONIC_MAIL',
      });

      try {
        const {
          SUPABASE_URL: supabaseBaseUrlLiteral,
          SUPABASE_SERVICE_ROLE_KEY: serviceRoleKeySecret,
        } = await ValidateEnvironmentContract(correlationIdentifier);

        const persistenceOutcomeLiteral = await InsertPendingSubscriberRecord({
          supabaseBaseUrlLiteral,
          serviceRoleKeySecret,
          emailAddressLiteral: validatedParameters.emailAddressLiteral,
          verificationTokenLiteral: validatedParameters.verificationTokenLiteral,
          localeIdentifierLiteral: validatedParameters.localeIdentifier,
          correlationIdentifier,
        });

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: PERSISTENCE_MODULE_IDENTIFIER,
          operationCodeLiteral: INSERTION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Estado de suscripción pendiente consolidado en Supabase.',
          semanticIntentTag: 'NEWSLETTER_PENDING_SUBSCRIPTION_PERSISTED',
          contextMetadataSnapshot: Object.freeze({
            targetTableLiteral: 'newsletter_subscribers',
            localeIdentifierLiteral: validatedParameters.localeIdentifier,
            maskedCitizenIdentityLiteral,
            persistenceOutcomeLiteral,
          }),
        });

        return persistenceOutcomeLiteral;
      } catch (caughtExecutionError: unknown) {
        const errorDescriptionLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: PERSISTENCE_MODULE_IDENTIFIER,
          operationCodeLiteral: INSERTION_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Fallo crítico al persistir suscripción pendiente en Supabase.',
          semanticIntentTag: 'INFRASTRUCTURE_IO_FAULT',
          contextMetadataSnapshot: Object.freeze({
            targetTableLiteral: 'newsletter_subscribers',
            maskedCitizenIdentityLiteral,
            errorTraceLiteral: errorDescriptionLiteral,
          }),
        });

        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        throw MapHttpErrorToException(500, 'FALLO_FISICO_PERSISTENCIA_NEWSLETTER', {
          originalErrorLiteral: errorDescriptionLiteral,
          correlationIdentifier,
        });
      }
    },
  );
};
