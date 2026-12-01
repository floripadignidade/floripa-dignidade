/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/ExecutePublicReactionFlowHelpers.ts
 * @section Interaction Logic - Public Reaction Flow Contracts & Error Helpers
 * @description Contratos de entrada/salida, validación híbrida de endpoints (rutas relativas
 * `/api/...` y URLs HTTPS) y normalización sin doble reporte para `ExecutePublicReactionFlow`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import type { IUserIdentity } from '@floripa-dignidade/contracts';
import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  CorrelationIdentifierSchema,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

export const FLOW_ORCHESTRATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'EXECUTE_PUBLIC_REACTION_FLOW_ORCHESTRATOR',
);
export const FLOW_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_REACTION_TRANSACTION_PIPELINE',
);
export const DEFERRED_OFFLINE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'REACTION_DEFERRED_OFFLINE',
);
export const TRANSACTION_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'REACTION_TRANSACTION_NOMINAL',
);

const isValidReactionEndpointAction = (endpointCandidateLiteral: string): boolean => {
  const isRelativeInternalPathBoolean = /^\/(?!\/)[^\s]*$/.test(endpointCandidateLiteral);
  if (isRelativeInternalPathBoolean) {
    return true;
  }

  try {
    const parsedUrl = new URL(endpointCandidateLiteral);
    const isLocalHttpBoolean =
      parsedUrl.protocol === 'http:' &&
      (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1');

    return parsedUrl.protocol === 'https:' || isLocalHttpBoolean;
  } catch {
    return false;
  }
};

/**
 * Contrato Zod para validar los parámetros del flujo de reacción (admite `/api/...` o HTTPS).
 */
export const ExecuteReactionParametersSchema = z
  .object({
    targetEntityIdentifier: z.string().uuid(),
    polarityNumeric: z.number().finite().min(-1).max(1),
    targetApiEndpointLiteral: z.string().trim().min(1).refine(isValidReactionEndpointAction, {
      message: 'INVALID_REACTION_TARGET_API_ENDPOINT',
    }),
    isNetworkOnlineBoolean: z.boolean(),
    activeCitizenIdentitySnapshot: z.custom<IUserIdentity>().optional(),
    emoticonIntentionLiteral: z.string().optional(),
    territorialContextLiteral: z.string().trim().min(1).optional(),
    localeIdentifier: z.string().optional(),
    IncrementPendingQueueAction: z.function(),
    correlationIdentifier: CorrelationIdentifierSchema.optional(),
  })
  .readonly();

/**
 * Contrato inmutable para la ejecución del flujo completo de una reacción cívica.
 */
export interface IExecuteReactionParameters {
  readonly targetEntityIdentifier: string;
  readonly polarityNumeric: number;
  readonly targetApiEndpointLiteral: string;
  readonly isNetworkOnlineBoolean: boolean;
  readonly activeCitizenIdentitySnapshot?: IUserIdentity | undefined;
  readonly emoticonIntentionLiteral?: string | undefined;
  readonly territorialContextLiteral?: string | undefined;
  readonly localeIdentifier?: string | undefined;
  readonly IncrementPendingQueueAction: () => void;
  readonly correlationIdentifier?: string | undefined;
}

/**
 * Resultado inmutable devuelto tras procesar o diferir offline la reacción pública.
 */
export interface IExecuteReactionFlowResult {
  readonly calculatedImpactWeightNumeric: number;
  readonly isQueuedOfflineBoolean: boolean;
}

/**
 * Normaliza fallos no tipados del flujo evitando doble reporte en `GlobalBaseException`.
 */
export const normalizeReactionFlowErrorAction = (
  caughtExecutionError: unknown,
  targetEntityIdentifier: string,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const systemException = new InternalSystemException('FALLO_EN_FLUJO_DE_REACCION', {
    originalErrorLiteral: errorDescriptionLiteral,
    entityIdentifier: targetEntityIdentifier,
    correlationIdentifier,
  });

  ReportForensicException(systemException, correlationIdentifier);
  return systemException;
};
