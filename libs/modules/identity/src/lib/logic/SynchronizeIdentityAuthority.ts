/**
 * @file libs/modules/identity/src/lib/logic/SynchronizeIdentityAuthority.ts
 * @section User Management & Identity - Authority Sync Orchestrator
 * @description Orquestador encargado de validar la solicitud de sincronización,
 * enmascarar el identificador UUID en telemetría (LGPD), mapear al esquema físico SQL
 * y despachar `PATCH` hacia `public.citizen_identities_ledger` vía PostgREST.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type ISynchronizeIdentityAuthorityParameters,
  SynchronizeIdentityAuthoritySchema,
} from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { MapIdentityAuthorityToPhysicalRecord } from './atomic/MapIdentityAuthorityToPhysicalRecord';
import { TransmitIdentityAuthorityLedgerPatch } from './atomic/TransmitIdentityAuthorityLedgerPatch';

const ORCHESTRATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'IDENTITY_AUTHORITY_SYNC_ORCHESTRATOR',
);
const SYNC_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_IDENTITY_SYNC_PIPELINE');
const SYNC_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('IDENTITY_SYNC_NOMINAL_SUCCESS');

const maskOpaqueUuidLiteral = (rawIdentifierLiteral: string): string =>
  rawIdentifierLiteral.length >= 12
    ? `${rawIdentifierLiteral.slice(0, 8)}...${rawIdentifierLiteral.slice(-4)}`
    : 'ID_PROTECTED';

/**
 * Sincroniza la mutación del coeficiente de autoridad en `public.citizen_identities_ledger`.
 *
 * @param parametersSnapshot - Identidad, organización, resultado de autoridad y correlación.
 * @returns {Promise<void>} Resuelve cuando la mutación PostgREST finaliza nominalmente.
 * @throws {ValidationException} Si los parámetros incumplen `SynchronizeIdentityAuthoritySchema`.
 * @throws {InternalSystemException} Si falla la conexión o escritura en Supabase.
 */
export const SynchronizeIdentityAuthority = async (
  parametersSnapshot: ISynchronizeIdentityAuthorityParameters,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    ORCHESTRATOR_MODULE_IDENTIFIER,
    SYNC_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        const parametersValidationResult =
          SynchronizeIdentityAuthoritySchema.safeParse(parametersSnapshot);

        if (!parametersValidationResult.success) {
          const validationException = new ValidationException('IDENTITY_SYNC_CONTRACT_VIOLATION', {
            validationIssuesCollection: parametersValidationResult.error.flatten(),
            correlationIdentifier,
          });
          ReportForensicException(validationException, correlationIdentifier);
          throw validationException;
        }

        const {
          identityIdentifier,
          authorityResultSnapshot,
          organizationIdentifier,
          correlationIdentifier: validatedCorrelationLiteral,
        } = parametersValidationResult.data;

        const maskedIdentityLiteral = maskOpaqueUuidLiteral(identityIdentifier);
        const infrastructureSecretsSnapshot = await ValidateEnvironmentContract(
          validatedCorrelationLiteral,
        );

        const physicalRecordSnapshot = MapIdentityAuthorityToPhysicalRecord(
          authorityResultSnapshot,
          validatedCorrelationLiteral,
        );

        await TransmitIdentityAuthorityLedgerPatch({
          primaryCloudUrlLiteral: infrastructureSecretsSnapshot.SUPABASE_URL,
          cloudSecurityKeySecret: infrastructureSecretsSnapshot.SUPABASE_SERVICE_ROLE_KEY,
          identityIdentifierLiteral: identityIdentifier,
          ledgerRecordSnapshot: physicalRecordSnapshot,
          correlationIdentifier: validatedCorrelationLiteral,
        });

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: SYNC_SUCCESS_OPERATION_CODE,
          correlationIdentifier: validatedCorrelationLiteral,
          messageContentLiteral:
            'Sincronización de autoridad institucional consolidada en el Ledger.',
          semanticIntentTag: 'DATA_LAKE_SYNC_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            identityMaskLiteral: maskedIdentityLiteral,
            organizationIdentifier,
            trustScoreNumeric: authorityResultSnapshot.authorityCoefficientNumeric,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          if (caughtExecutionError instanceof InternalSystemException) {
            ReportForensicException(caughtExecutionError, correlationIdentifier);
          }
          throw caughtExecutionError;
        }

        const originalErrorLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : 'UNKNOWN_ORCHESTRATION_FAULT';
        const internalException = new InternalSystemException('IDENTITY_SYNC_ORCHESTRATOR_FAULT', {
          originalErrorLiteral,
          correlationIdentifier,
        });
        ReportForensicException(internalException, correlationIdentifier);
        throw internalException;
      }
    },
  );
};
