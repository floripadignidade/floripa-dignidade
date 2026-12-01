/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/adapters/atomic/PersistForensicReportToDisk.ts
 * @section Adversarial Adapters - Forensic Persistence Atom
 * @description Átomo encargado de la escritura física controlada de reportes forenses
 * en el sistema de archivos local mediante `node:fs/promises`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Hardware Isolation).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { promises as filesystemPromises } from 'node:fs';
import * as fileSystemPath from 'node:path';

import { InternalSystemException } from '@floripa-dignidade/exceptions';

/**
 * Escribe el reporte físico JSON en el directorio especificado.
 *
 * @param targetDirectoryLiteral - Ruta absoluta o relativa del directorio destino.
 * @param fileNameLiteral - Nombre del archivo de salida con extensión `.json`.
 * @param payload - Objeto serializable a persistir en disco.
 * @returns {Promise<string>} Ruta final del archivo persistido.
 * @throws {InternalSystemException} Si el sistema de archivos deniega la operación.
 */
export const PersistForensicReportToDisk = async (
  targetDirectoryLiteral: string,
  fileNameLiteral: string,
  payload: Record<string, unknown>,
): Promise<string> => {
  const finalFilePathLiteral = fileSystemPath.join(targetDirectoryLiteral, fileNameLiteral);

  try {
    await filesystemPromises.mkdir(targetDirectoryLiteral, { recursive: true });
    await filesystemPromises.writeFile(
      finalFilePathLiteral,
      JSON.stringify(payload, null, 2),
      'utf-8',
    );

    return finalFilePathLiteral;
  } catch (caughtError: unknown) {
    throw new InternalSystemException('HARDWARE_IO_PERSISTENCE_FAULT', {
      originalErrorLiteral:
        caughtError instanceof Error ? caughtError.message : String(caughtError),
      targetPathLiteral: finalFilePathLiteral,
    });
  }
};
