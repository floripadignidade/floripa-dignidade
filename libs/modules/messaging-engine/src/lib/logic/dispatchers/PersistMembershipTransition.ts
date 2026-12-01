/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/PersistMembershipTransition.ts
 * @section Messaging Logic - Membership Persistence Dispatcher (Atom)
 * @description Átomo I/O encargado del upsert idempotente en `public.group_memberships_ledger`
 * mediante `?on_conflict=citizen_id,group_id`, transporte HTTPS (ADR 0015), timeout SRE
 * (`10_000 ms`) y cabecera `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { MapHttpErrorToException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  createMessagingTimeoutSignalAction,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
} from '../atomic/MessagingOrchestrationHelpers';
import type { IPrimaryDatabaseHeadersResult } from './CreatePrimaryDatabaseHeaders';

const DISPATCHER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'MEMBERSHIP_PERSISTENCE_DISPATCHER',
);
const TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_MEMBERSHIP_CLOUD_UPSERT');
const SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('MEMBERSHIP_CLOUD_UPSERT_SUCCESS');
const FAILURE_OPERATION_CODE = OperationCodeSchema.parse('MEMBERSHIP_CLOUD_UPSERT_FAULT');
const LEDGER_TABLE_NAME_LITERAL = 'group_memberships_ledger';
const REQUEST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;
const MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY = 256;

const PersistMembershipInputSchema = z
  .object({
    cloudUrlLiteral: z
      .string()
      .trim()
      .url({ message: 'INVALID_MEMBERSHIP_CLOUD_ENDPOINT_URL' })
      .refine((urlLiteral: string): boolean => urlLiteral.startsWith('https://'), {
        message: 'MEMBERSHIP_PERSISTENCE_REQUIRES_HTTPS_TLS',
      }),
    securityHeaders: z
      .object({
        'Content-Type': z.string().min(1),
        apikey: z.string().min(10),
        Authorization: z.string().min(10),
        Prefer: z.string().min(1),
      })
      .readonly(),
    membershipPayload: z
      .record(z.string(), z.unknown())
      .refine((payloadSnapshot) => Object.keys(payloadSnapshot).length > 0, {
        message: 'EMPTY_MEMBERSHIP_PAYLOAD_PROHIBITED',
      })
      .readonly(),
  })
  .readonly();

const buildIdempotentUpsertHeaders = (
  securityHeaders: IPrimaryDatabaseHeadersResult,
): IPrimaryDatabaseHeadersResult => {
  const hasMergeDirectiveBoolean = securityHeaders.Prefer.includes('resolution=merge-duplicates');
  return Object.freeze({
    ...securityHeaders,
    Prefer: hasMergeDirectiveBoolean
      ? securityHeaders.Prefer
      : `${securityHeaders.Prefer}, resolution=merge-duplicates`,
  });
};

const executeMembershipUpsertFetch = async (
  normalizedBaseUrlLiteral: string,
  upsertHeadersSnapshot: IPrimaryDatabaseHeadersResult,
  membershipPayload: Readonly<Record<string, unknown>>,
  correlationIdentifier: CorrelationIdentifier,
): Promise<void> => {
  const targetEndpointLiteral = `${normalizedBaseUrlLiteral}/rest/v1/${LEDGER_TABLE_NAME_LITERAL}?on_conflict=citizen_id,group_id`;
  const timeoutSignal = createMessagingTimeoutSignalAction(
    REQUEST_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  );

  const outgoingResponse = await fetch(targetEndpointLiteral, {
    method: 'POST',
    headers: {
      ...upsertHeadersSnapshot,
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    body: JSON.stringify(membershipPayload),
    ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
  });

  if (!outgoingResponse.ok) {
    const rawErrorSnippetLiteral = await outgoingResponse
      .text()
      .then((textLiteral) => textLiteral.slice(0, MAXIMUM_ERROR_SNIPPET_LENGTH_QUANTITY))
      .catch(() => '');

    throw reportMessagingExceptionOnceAction(
      MapHttpErrorToException(outgoingResponse.status, 'MEMBERSHIP_LEDGER_PERSISTENCE_REJECTED', {
        httpStatusNumeric: outgoingResponse.status,
        statusTextLiteral: outgoingResponse.statusText,
        targetTableLiteral: LEDGER_TABLE_NAME_LITERAL,
        correlationIdentifier,
        ...(rawErrorSnippetLiteral.length > 0 && { rawErrorSnippetLiteral }),
      }),
      correlationIdentifier,
    );
  }
};

/**
 * Ejecuta el upsert idempotente sobre `public.group_memberships_ledger`.
 */
export const PersistMembershipTransition = async (
  cloudUrl: string,
  securityHeaders: IPrimaryDatabaseHeadersResult,
  membershipPayload: Readonly<Record<string, unknown>>,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback ?? membershipPayload?.['last_action_correlation_id'],
  );

  return await TraceExecutionTime(
    DISPATCHER_MODULE_IDENTIFIER,
    TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      const validationResult = PersistMembershipInputSchema.safeParse({
        cloudUrlLiteral: cloudUrl,
        securityHeaders,
        membershipPayload,
      });

      if (!validationResult.success) {
        const invalidFieldsCollection = Object.keys(validationResult.error.flatten().fieldErrors);
        throw reportMessagingExceptionOnceAction(
          new ValidationException('PARAMETROS_PERSISTENCIA_MEMBRESIA_INVALIDOS', {
            invalidFieldsCollection,
            correlationIdentifier,
          }),
          correlationIdentifier,
        );
      }

      const validatedData = validationResult.data;
      const normalizedBaseUrlLiteral = validatedData.cloudUrlLiteral.replace(/\/+$/, '');
      const upsertHeadersSnapshot = buildIdempotentUpsertHeaders(validatedData.securityHeaders);

      try {
        await executeMembershipUpsertFetch(
          normalizedBaseUrlLiteral,
          upsertHeadersSnapshot,
          validatedData.membershipPayload,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: DISPATCHER_MODULE_IDENTIFIER,
          operationCodeLiteral: SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Transición de membresía persistida en Supabase.',
          semanticIntentTag: 'MEMBERSHIP_LEDGER_UPSERT_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            targetTableLiteral: LEDGER_TABLE_NAME_LITERAL,
            preferHeaderLiteral: upsertHeadersSnapshot.Prefer,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          DISPATCHER_MODULE_IDENTIFIER,
          FAILURE_OPERATION_CODE,
          'FALLO_FISICO_PERSISTENCIA_MEMBRESIA',
          correlationIdentifier,
          { targetTableLiteral: LEDGER_TABLE_NAME_LITERAL },
        );
      }
    },
  );
};
