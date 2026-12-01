/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/ArchiveMessageThread.ts
 * @section Messaging Logic - Thread Archiving Orchestrator
 * @description Orquestador encargado de archivar lógicamente hilos de conversación
 * (`ARCHIVED_BY_USER`) validando propiedad del actor y evitando reportes forenses duplicados.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveMessagingDictionary } from '../../i18n/ResolveMessagingDictionary';
import {
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { CreatePrimaryDatabaseHeaders } from '../dispatchers/CreatePrimaryDatabaseHeaders';
import { UpdateMessageThreadStatus } from './UpdateMessageThreadStatus';

const ArchiveThreadRequestSchema = z
  .object({
    targetThreadIdentifier: z
      .string()
      .uuid()
      .describe('Identificador único del hilo de conversación a archivar.'),
    activeActorIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID del ciudadano solicitante para control anti-IDOR.'),
  })
  .readonly();

const THREAD_MUTATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'MESSAGE_THREAD_ARCHIVE_ORCHESTRATOR',
);
const ARCHIVE_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_THREAD_ARCHIVE_FLOW');
const ARCHIVE_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('THREAD_ARCHIVED_SUCCESSFULLY');
const ARCHIVE_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('THREAD_ARCHIVE_COLLAPSE');

/**
 * Archiva lógicamente un hilo de mensajería directa verificado contra la identidad del actor.
 */
export const ArchiveMessageThread = async (
  unvalidatedRequestSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    THREAD_MUTATOR_IDENTIFIER,
    ARCHIVE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const dictionarySnapshot = ResolveMessagingDictionary(localeIdentifier);

      try {
        const validationResult = ArchiveThreadRequestSchema.safeParse(unvalidatedRequestSnapshot);
        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('DATOS_DE_ARCHIVADO_INVALIDOS', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const { targetThreadIdentifier, activeActorIdentifier } = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const securityHeadersSnapshot = CreatePrimaryDatabaseHeaders(
          serviceRoleKeySecret,
          'minimal',
        );

        await UpdateMessageThreadStatus(
          supabaseBaseUrlLiteral,
          securityHeadersSnapshot,
          targetThreadIdentifier,
          activeActorIdentifier,
          'ARCHIVED_BY_USER',
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: THREAD_MUTATOR_IDENTIFIER,
          operationCodeLiteral: ARCHIVE_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.THREAD_ARCHIVED_NOMINAL,
          semanticIntentTag: 'MESSAGE_THREAD_ARCHIVED',
          contextMetadataSnapshot: Object.freeze({ targetThreadIdentifier }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          THREAD_MUTATOR_IDENTIFIER,
          ARCHIVE_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_MUTACION_DE_HILO_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
