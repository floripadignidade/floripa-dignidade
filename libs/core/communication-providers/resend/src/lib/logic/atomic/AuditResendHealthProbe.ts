/**
 * @file libs/core/communication-providers/resend/src/lib/logic/atomic/AuditResendHealthProbe.ts
 * @section Resend Provider - Infrastructure Health Probe (Atom)
 * @description Evalúa disponibilidad, autenticación y latencia física del servicio transaccional
 * Resend mediante consulta a la API de dominios con timeout SRE explícito y reconocimiento de
 * claves de alcance restringido (`restricted_api_key`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Resend } from 'resend';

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
  ResendConfigurationSchema,
} from '../../schemas/ResendEmail.schema';

const RESEND_PROVIDER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'RESEND_COMMUNICATION_PROVIDER',
);

const HEALTH_PROBE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'HEALTH_CHECK_PROBE_OPERATION',
);

const INVALID_CONFIGURATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INVALID_RESEND_CONFIGURATION',
);

const RESTRICTED_KEY_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXTERNAL_PROVIDER_RESTRICTED_KEY_NOMINAL',
);

const HEALTH_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXTERNAL_PROVIDER_HEALTH_NOMINAL',
);

const HEALTH_DOWN_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXTERNAL_PROVIDER_HEALTH_DOWN',
);

const RESTRICTED_API_KEY_ERROR_NAME_LITERAL = 'restricted_api_key';
const RESEND_HEALTH_PROBE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

interface IResendProbeEvaluationVerdict {
  readonly isServiceHealthyBoolean: boolean;
  readonly isRestrictedSendingKeyBoolean: boolean;
  readonly statusDescriptionLiteral: string;
}

interface IResendDomainsListResponse {
  readonly data: unknown;
  readonly error: { readonly name?: string; readonly message?: string } | null;
}

const evaluateResendProbeOutcomeAction = (
  hasDomainDataBoolean: boolean,
  rawErrorSignalSnapshot: { readonly name?: string; readonly message?: string } | null,
): IResendProbeEvaluationVerdict => {
  if (hasDomainDataBoolean) {
    return Object.freeze({
      isServiceHealthyBoolean: true,
      isRestrictedSendingKeyBoolean: false,
      statusDescriptionLiteral:
        'Sonda de salud exitosa: Resend API responde correctamente con acceso pleno.',
    });
  }

  const isRestrictedKeyBoolean =
    rawErrorSignalSnapshot?.name === RESTRICTED_API_KEY_ERROR_NAME_LITERAL ||
    rawErrorSignalSnapshot?.message?.includes('restricted to only send emails') === true;

  if (isRestrictedKeyBoolean) {
    return Object.freeze({
      isServiceHealthyBoolean: true,
      isRestrictedSendingKeyBoolean: true,
      statusDescriptionLiteral:
        'Sonda de salud exitosa: Resend API autenticada con clave restringida de solo envío (restricted_api_key).',
    });
  }

  const errorDescriptionLiteral =
    rawErrorSignalSnapshot?.message ?? 'El proveedor Resend devolvió un estado no disponible.';

  return Object.freeze({
    isServiceHealthyBoolean: false,
    isRestrictedSendingKeyBoolean: false,
    statusDescriptionLiteral: `Sonda de salud fallida: ${errorDescriptionLiteral}`,
  });
};

const executeDomainsListWithTimeoutAction = async (
  resendClientInstance: Resend,
): Promise<IResendDomainsListResponse> => {
  let probeTimeoutIdentifier: ReturnType<typeof setTimeout> | undefined;

  const timeoutGuardPromise = new Promise<never>((_, rejectAction) => {
    probeTimeoutIdentifier = setTimeout(() => {
      rejectAction(
        new Error(
          `RESEND_HEALTH_PROBE_TIMEOUT_EXCEEDED_${RESEND_HEALTH_PROBE_TIMEOUT_IN_MILLISECONDS_QUANTITY}_MS`,
        ),
      );
    }, RESEND_HEALTH_PROBE_TIMEOUT_IN_MILLISECONDS_QUANTITY);
  });

  try {
    return await Promise.race([resendClientInstance.domains.list(), timeoutGuardPromise]);
  } finally {
    if (probeTimeoutIdentifier !== undefined) {
      clearTimeout(probeTimeoutIdentifier);
    }
  }
};

const emitProbeFailureTelemetryAction = (
  correlationIdentifier: CorrelationIdentifier,
  operationCodeLiteral: OperationCode,
  semanticIntentTag: string,
  messageContentLiteral: string,
  contextMetadataSnapshot: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: RESEND_PROVIDER_MODULE_IDENTIFIER,
    operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral,
    semanticIntentTag,
    contextMetadataSnapshot: Object.freeze(contextMetadataSnapshot),
  });
};

/**
 * Audita activamente las credenciales y disponibilidad física del proveedor transaccional Resend.
 *
 * @param providerConfigurationSnapshot - Configuración técnica con clave de API y remitente autorizado.
 * @param correlationIdentifierFallback - Identificador de correlación opcional para trazabilidad distribuida.
 * @returns {Promise<boolean>} Verdadero si el proveedor responde nominalmente o con clave de solo envío.
 */
export const AuditResendHealthProbe = async (
  providerConfigurationSnapshot: IResendConfiguration,
  correlationIdentifierFallback?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const configurationValidationResult = ResendConfigurationSchema.safeParse(
    providerConfigurationSnapshot,
  );

  if (!configurationValidationResult.success) {
    emitProbeFailureTelemetryAction(
      correlationIdentifier,
      INVALID_CONFIGURATION_OPERATION_CODE,
      'INFRASTRUCTURE_HEALTH_PROBE_INVALID_CONFIGURATION',
      'Sonda de salud abortada: la configuración del proveedor Resend incumple el contrato.',
      {
        invalidConfigurationFieldsCollection: Object.keys(
          configurationValidationResult.error.flatten().fieldErrors,
        ),
      },
    );

    return false;
  }

  const validatedConfiguration = configurationValidationResult.data;

  return await TraceExecutionTime(
    RESEND_PROVIDER_MODULE_IDENTIFIER,
    HEALTH_PROBE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const resendClientInstance = new Resend(validatedConfiguration.securityApiKeySecret);

      try {
        const { data: domainsDataSnapshot, error: probeErrorSignalSnapshot } =
          await executeDomainsListWithTimeoutAction(resendClientInstance);

        const evaluationVerdict = evaluateResendProbeOutcomeAction(
          domainsDataSnapshot !== null,
          probeErrorSignalSnapshot,
        );

        if (!evaluationVerdict.isServiceHealthyBoolean) {
          throw new Error(evaluationVerdict.statusDescriptionLiteral);
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: RESEND_PROVIDER_MODULE_IDENTIFIER,
          operationCodeLiteral: evaluationVerdict.isRestrictedSendingKeyBoolean
            ? RESTRICTED_KEY_NOMINAL_OPERATION_CODE
            : HEALTH_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: evaluationVerdict.statusDescriptionLiteral,
          semanticIntentTag: 'INFRASTRUCTURE_HEALTH_PROBE_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            isServiceAvailableBoolean: true,
            isRestrictedSendingKeyBoolean: evaluationVerdict.isRestrictedSendingKeyBoolean,
            defaultFromAddressLiteral: validatedConfiguration.defaultFromAddressLiteral,
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        const errorDescriptionLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        emitProbeFailureTelemetryAction(
          correlationIdentifier,
          HEALTH_DOWN_OPERATION_CODE,
          'INFRASTRUCTURE_HEALTH_PROBE_FAILURE',
          `Sonda de salud fallida: El proveedor Resend no responde nominalmente (${errorDescriptionLiteral}).`,
          {
            errorTraceLiteral: errorDescriptionLiteral,
            defaultFromAddressLiteral: validatedConfiguration.defaultFromAddressLiteral,
          },
        );

        return false;
      }
    },
  );
};
