/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/ExecutePublicReactionFlow.ts
 * @section Interaction Logic - Public Reaction Execution Flow (Orchestrator)
 * @description Orquestador de ejecución íntegra de reacciones cívicas: valida parámetros
 * (incluidos endpoints relativos `/api/...`), ensambla y procesa el payload bajo ISO 20488,
 * persiste payloads en modo offline para reconciliación posterior y despacha por red sin
 * duplicar reportes forenses.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveInteractionDictionary } from '../../i18n/ResolveInteractionDictionary';
import { ProcessPublicReactionTransaction } from '../ProcessPublicReactionTransaction';
import { BuildPublicReactionPayload } from './BuildPublicReactionPayload';
import {
  DEFERRED_OFFLINE_OPERATION_CODE,
  ExecuteReactionParametersSchema,
  FLOW_ORCHESTRATOR_MODULE_IDENTIFIER,
  FLOW_TRACE_OPERATION_CODE,
  type IExecuteReactionFlowResult,
  type IExecuteReactionParameters,
  normalizeReactionFlowErrorAction,
  TRANSACTION_NOMINAL_OPERATION_CODE,
} from './ExecutePublicReactionFlowHelpers';
import { EnqueueOfflineReactionAction } from './OfflineReactionQueueStorage';
import { TransmitPublicReactionToCloud } from './TransmitPublicReactionToCloud';

export type { IExecuteReactionFlowResult, IExecuteReactionParameters };

/**
 * Ejecuta el pipeline de procesamiento, persistencia offline o transmisión cloud de una reacción.
 *
 * @param executionParametersSnapshot - Parámetros validados de la interacción ciudadana.
 * @returns {Promise<IExecuteReactionFlowResult>} Peso calculado e indicador de diferimiento offline.
 * @throws {ValidationException} Si los parámetros incumplen `ExecuteReactionParametersSchema`.
 * @throws {InternalSystemException} Si ocurre un colapso de red o transporte.
 */
export const ExecutePublicReactionFlow = async (
  executionParametersSnapshot: IExecuteReactionParameters,
): Promise<IExecuteReactionFlowResult> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    executionParametersSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    FLOW_ORCHESTRATOR_MODULE_IDENTIFIER,
    FLOW_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IExecuteReactionFlowResult> => {
      const inputValidationResult = ExecuteReactionParametersSchema.safeParse(
        executionParametersSnapshot,
      );

      if (!inputValidationResult.success) {
        const validationException = new ValidationException(
          'PARAMETROS_DE_EJECUCION_DE_REACCION_INVALIDOS',
          {
            structuralIssuesCollection: inputValidationResult.error.flatten(),
            correlationIdentifier,
          },
        );
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      const {
        targetEntityIdentifier,
        polarityNumeric,
        targetApiEndpointLiteral,
        isNetworkOnlineBoolean,
        activeCitizenIdentitySnapshot,
        emoticonIntentionLiteral,
        territorialContextLiteral,
        localeIdentifier,
        IncrementPendingQueueAction,
      } = inputValidationResult.data;

      try {
        const rawPayloadSnapshot = BuildPublicReactionPayload(
          targetEntityIdentifier,
          polarityNumeric,
          activeCitizenIdentitySnapshot,
          emoticonIntentionLiteral,
          territorialContextLiteral,
        );
        const validatedReactionSnapshot = await ProcessPublicReactionTransaction(
          rawPayloadSnapshot,
          activeCitizenIdentitySnapshot,
          correlationIdentifier,
          localeIdentifier,
        );
        const dictionarySnapshot = ResolveInteractionDictionary(localeIdentifier);

        if (!isNetworkOnlineBoolean) {
          EnqueueOfflineReactionAction({
            targetApiEndpointLiteral,
            reactionSnapshot: validatedReactionSnapshot,
            enqueuedAtTimestampISO: new Date().toISOString(),
            correlationIdentifier,
          });
          IncrementPendingQueueAction();

          void EmitTelemetrySignal({
            occurrenceTimestampISO: new Date().toISOString(),
            severityLevelLiteral: 'WARNING',
            moduleIdentifierLiteral: FLOW_ORCHESTRATOR_MODULE_IDENTIFIER,
            operationCodeLiteral: DEFERRED_OFFLINE_OPERATION_CODE,
            correlationIdentifier,
            messageContentLiteral: dictionarySnapshot.logs.OFFLINE_DEFERRAL,
            semanticIntentTag: 'OFFLINE_STATE_RECOVERY',
            contextMetadataSnapshot: Object.freeze({ targetEntityIdentifier }),
          });

          return Object.freeze({
            calculatedImpactWeightNumeric: validatedReactionSnapshot.calculatedImpactWeightNumeric,
            isQueuedOfflineBoolean: true,
          });
        }

        await TransmitPublicReactionToCloud(
          targetApiEndpointLiteral,
          validatedReactionSnapshot,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: FLOW_ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: TRANSACTION_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.REACTION_RECEIVED,
          semanticIntentTag: 'DATA_LAKE_INGESTION',
          contextMetadataSnapshot: Object.freeze({
            targetEntityIdentifier,
            calculatedImpactWeightNumeric: validatedReactionSnapshot.calculatedImpactWeightNumeric,
          }),
        });

        return Object.freeze({
          calculatedImpactWeightNumeric: validatedReactionSnapshot.calculatedImpactWeightNumeric,
          isQueuedOfflineBoolean: false,
        });
      } catch (caughtExecutionError: unknown) {
        throw normalizeReactionFlowErrorAction(
          caughtExecutionError,
          targetEntityIdentifier,
          correlationIdentifier,
        );
      }
    },
  );
};
