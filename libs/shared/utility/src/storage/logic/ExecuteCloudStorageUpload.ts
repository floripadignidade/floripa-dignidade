/**
 * @file libs/shared/utility/src/storage/logic/ExecuteCloudStorageUpload.ts
 * @section Storage Logic - Physical Cloud Storage Dispatcher
 * @description Orquestador de I/O encargado de ejecutar la transferencia binaria segura
 * hacia almacenamiento cloud (Supabase Storage / S3-Compatible) con validación Zod,
 * cabeceras inmutables, control de timeout vía `AbortController` y telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  CloudStorageUploadParametersSchema,
  type ICloudStorageUploadParameters,
  type IValidatedCloudStorageUploadParameters,
} from '../schemas/CloudStorageUpload.schema';
import { BuildCloudStorageUploadHeaders } from './BuildCloudStorageUploadHeaders';
import { ConvertUint8ArrayToExactArrayBuffer } from './ConvertUint8ArrayToExactArrayBuffer';
import { NormalizeCloudStorageUploadError } from './NormalizeCloudStorageUploadError';

export { CloudStorageUploadParametersSchema, type ICloudStorageUploadParameters };

const STORAGE_DISPATCHER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'CLOUD_STORAGE_PHYSICAL_DISPATCHER',
);
const UPLOAD_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_PHYSICAL_BINARY_UPLOAD',
);
const UPLOAD_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLOUD_UPLOAD_NOMINAL_SUCCESS',
);
const UPLOAD_VALIDATION_WARNING_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLOUD_UPLOAD_CONTRACT_VIOLATION',
);
const UPLOAD_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLOUD_UPLOAD_PHYSICAL_FAULT',
);
const MAXIMUM_RESPONSE_DIAGNOSTIC_SNIPPET_LENGTH_QUANTITY = 256;

const extractSanitizedEndpointPathLiteral = (rawUrlLiteral: string): string => {
  try {
    const parsedUrl = new URL(rawUrlLiteral);
    return `${parsedUrl.origin}${parsedUrl.pathname}`;
  } catch {
    return 'INVALID_STORAGE_ENDPOINT';
  }
};

const validateUploadParametersOrThrowAction = (
  parametersSnapshot: ICloudStorageUploadParameters,
  correlationIdentifier: CorrelationIdentifier,
): IValidatedCloudStorageUploadParameters => {
  const validationResult = CloudStorageUploadParametersSchema.safeParse(parametersSnapshot);
  if (validationResult.success) return validationResult.data;

  const validationIssuesCollection = validationResult.error.flatten();
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: STORAGE_DISPATCHER_MODULE_IDENTIFIER,
    operationCodeLiteral: UPLOAD_VALIDATION_WARNING_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Carga multimedia bloqueada en frontera por violación del contrato de parámetros.',
    semanticIntentTag: 'MULTIMEDIA_UPLOAD_CONTRACT_VIOLATION',
    contextMetadataSnapshot: Object.freeze({ validationIssuesCollection }),
  });

  const validationException = new ValidationException('INVALID_CLOUD_STORAGE_UPLOAD_PARAMETERS', {
    validationIssuesCollection,
    correlationIdentifier,
  });
  ReportForensicException(validationException, correlationIdentifier);
  throw validationException;
};

const dispatchBinaryTransferAction = async (
  validatedParameters: IValidatedCloudStorageUploadParameters,
  endpointSanitizedPathLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): Promise<void> => {
  const abortControllerInstance = new AbortController();
  const timeoutHandleReference = setTimeout(
    () => abortControllerInstance.abort(),
    validatedParameters.timeoutInMillisecondsQuantity,
  );

  try {
    const uploadHeadersSnapshot = BuildCloudStorageUploadHeaders({
      cloudAccessSecurityKeySecret: validatedParameters.cloudAccessSecurityKeySecret,
      contentMimeTypeLiteral: validatedParameters.contentMimeTypeLiteral,
      isUpsertEnabledBoolean: validatedParameters.isUpsertEnabledBoolean,
      cacheControlSecondsLiteral: validatedParameters.cacheControlSecondsLiteral,
    });

    const networkResponse = await fetch(validatedParameters.targetUploadEndpointLiteral, {
      method: 'POST',
      headers: { ...uploadHeadersSnapshot },
      body: ConvertUint8ArrayToExactArrayBuffer(validatedParameters.binaryContentBody),
      signal: abortControllerInstance.signal,
    });

    if (!networkResponse.ok) {
      const rawErrorSnippetLiteral = await networkResponse
        .text()
        .then((textLiteral) =>
          textLiteral.slice(0, MAXIMUM_RESPONSE_DIAGNOSTIC_SNIPPET_LENGTH_QUANTITY),
        )
        .catch(() => '');

      throw MapHttpErrorToException(networkResponse.status, 'STORAGE_UPLOAD_REJECTED_BY_PROVIDER', {
        httpStatusNumeric: networkResponse.status,
        statusTextLiteral: networkResponse.statusText,
        endpointSanitizedPathLiteral,
        ...(rawErrorSnippetLiteral.length > 0 && { rawErrorSnippetLiteral }),
      });
    }

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: STORAGE_DISPATCHER_MODULE_IDENTIFIER,
      operationCodeLiteral: UPLOAD_SUCCESS_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Transferencia física de activo multimedia completada.',
      semanticIntentTag: 'MULTIMEDIA_CLOUD_UPLOAD_SUCCESS',
      contextMetadataSnapshot: Object.freeze({
        contentMimeTypeLiteral: validatedParameters.contentMimeTypeLiteral,
        payloadSizeBytesQuantity: validatedParameters.binaryContentBody.byteLength,
        endpointSanitizedPathLiteral,
      }),
    });
  } finally {
    clearTimeout(timeoutHandleReference);
  }
};

/**
 * Ejecuta el despacho binario seguro hacia el servicio de almacenamiento en la nube.
 *
 * @param parametersSnapshot - Configuración HTTPS, credenciales, MIME y búfer binario.
 * @returns {Promise<void>} Promesa resuelta cuando la nube confirma la persistencia.
 */
export const ExecuteCloudStorageUpload = async (
  parametersSnapshot: ICloudStorageUploadParameters,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );
  const validatedParameters = validateUploadParametersOrThrowAction(
    parametersSnapshot,
    correlationIdentifier,
  );
  const endpointSanitizedPathLiteral = extractSanitizedEndpointPathLiteral(
    validatedParameters.targetUploadEndpointLiteral,
  );

  return await TraceExecutionTime(
    STORAGE_DISPATCHER_MODULE_IDENTIFIER,
    UPLOAD_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        await dispatchBinaryTransferAction(
          validatedParameters,
          endpointSanitizedPathLiteral,
          correlationIdentifier,
        );
      } catch (caughtExecutionError: unknown) {
        const normalizedException = NormalizeCloudStorageUploadError(
          caughtExecutionError,
          endpointSanitizedPathLiteral,
          validatedParameters.timeoutInMillisecondsQuantity,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: STORAGE_DISPATCHER_MODULE_IDENTIFIER,
          operationCodeLiteral: UPLOAD_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Fallo crítico en el enlace físico de carga multimedia en la nube.',
          semanticIntentTag: 'INFRASTRUCTURE_IO_FAULT',
          contextMetadataSnapshot: Object.freeze({
            httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
            endpointSanitizedPathLiteral,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
