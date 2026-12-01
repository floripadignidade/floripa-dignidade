/**
 * @file libs/core/telemetry/src/lib/logic/drivers/TelemetryBackgroundProcessor.worker.ts
 * @section Telemetry Logic - Background Worker Processor
 * @description Procesador asíncrono en Web Worker dedicado al cálculo determinista de
 * huellas SHA-256 fuera del hilo principal para sostener 120 FPS en el navegador.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Web Worker Threading).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GenerateForensicHash } from '../atomic/GenerateForensicHash';

type TTelemetryWorkerCommand = 'PERFORM_FORENSIC_HASH';

interface IWorkerIncomingMessage {
  readonly commandLiteral: TTelemetryWorkerCommand;
  readonly transactionIdentifier: string;
  readonly dataPayload: Record<string, unknown>;
}

const executeWorkerCommandAction = async (
  commandLiteral: TTelemetryWorkerCommand,
  dataPayload: Record<string, unknown>,
): Promise<{ readonly hash: string }> => {
  if (commandLiteral !== 'PERFORM_FORENSIC_HASH') {
    throw new Error(`UNKNOWN_WORKER_COMMAND: ${String(commandLiteral)}`);
  }

  const hashResult = await GenerateForensicHash(dataPayload);
  return { hash: hashResult };
};

const handleWorkerMessageEventAction = async (
  incomingMessagePayload: IWorkerIncomingMessage | undefined,
): Promise<void> => {
  if (!incomingMessagePayload || typeof incomingMessagePayload.transactionIdentifier !== 'string') {
    return;
  }

  const { commandLiteral, transactionIdentifier, dataPayload } = incomingMessagePayload;

  try {
    const resultData = await executeWorkerCommandAction(commandLiteral, dataPayload);

    postMessage({
      transactionIdentifier,
      isOperationSuccessfulBoolean: true,
      resultData,
    });
  } catch (caughtError: unknown) {
    postMessage({
      transactionIdentifier,
      isOperationSuccessfulBoolean: false,
      errorDescriptionLiteral:
        caughtError instanceof Error ? caughtError.message : String(caughtError),
    });
  }
};

addEventListener('message', (incomingMessageEvent: MessageEvent<IWorkerIncomingMessage>) => {
  void handleWorkerMessageEventAction(incomingMessageEvent.data);
});
