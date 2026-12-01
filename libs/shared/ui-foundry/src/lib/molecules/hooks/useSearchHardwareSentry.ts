'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/hooks/useSearchHardwareSentry.ts
 * @section UI Logic - Search Hardware Sentry (Hook)
 * @description Orquestador sensorial encargado de monitorear atajos de teclado
 * (`Ctrl/Cmd + K`) y gestionar los estados de foco del hardware de entrada.
 * Emite señales conformes a `TelemetrySignalSchema` y estabiliza todas las
 * referencias devueltas para mantener el rendimiento de React 19.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Rendimiento y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

/**
 * @interface IUseSearchHardwareSentryResult
 * @description Contrato de salida inmutable para el control del hardware de entrada.
 */
interface IUseSearchHardwareSentryResult {
  /** Referencia física al elemento input del DOM para control directo. */
  readonly inputHardwareReference: React.RefObject<HTMLInputElement | null>;
  /** Indica si el hardware de entrada posee el foco de interacción activo. */
  readonly isInputFocusedBoolean: boolean;
  /** Acción estable para forzar el estado de foco en el hardware. */
  readonly handleFocusAction: () => void;
  /** Acción estable para desactivar el foco con retardo de seguridad SRE. */
  readonly handleBlurAction: () => void;
}

const SENSOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'SEARCH_HARDWARE_SENTRY_HOOK',
);

const KEYBOARD_SHORTCUT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'KEYBOARD_SHORTCUT_DETECTED',
);

const BLUR_GRACE_DELAY_IN_MILLISECONDS_QUANTITY = 200;

/**
 * Hook de vigilancia para la interacción física con el motor de descubrimiento.
 *
 * @param isShortcutEnabledBoolean - Define si la escucha del teclado debe activarse.
 * @returns {IUseSearchHardwareSentryResult} Sensores y acciones de hardware memoizadas.
 */
export const useSearchHardwareSentry = (
  isShortcutEnabledBoolean: boolean,
): IUseSearchHardwareSentryResult => {
  const inputHardwareReference = useRef<HTMLInputElement>(null);
  const blurTimeoutReference = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isInputFocusedBoolean, setIsInputFocusedBoolean] = useState(false);

  useEffect(() => {
    if (!isShortcutEnabledBoolean || typeof window === 'undefined') {
      return;
    }

    const handleKeyDownAction = (keyboardEvent: KeyboardEvent): void => {
      const isCommandActiveBoolean =
        (keyboardEvent.metaKey || keyboardEvent.ctrlKey) && keyboardEvent.key.toLowerCase() === 'k';

      if (isCommandActiveBoolean) {
        keyboardEvent.preventDefault();

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: SENSOR_MODULE_IDENTIFIER,
          operationCodeLiteral: KEYBOARD_SHORTCUT_OPERATION_CODE,
          correlationIdentifier: GenerateCorrelationIdentifier(),
          messageContentLiteral: 'Atajo de hardware [Ctrl/Cmd + K] activado. Delegando foco.',
          semanticIntentTag: 'UI_HARDWARE_INTERACTION',
          contextMetadataSnapshot: Object.freeze({
            shortcutKeyLiteral: 'K',
            isMetaKeyBoolean: keyboardEvent.metaKey,
            isCtrlKeyBoolean: keyboardEvent.ctrlKey,
          }),
        });

        inputHardwareReference.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDownAction, { passive: false });

    return () => {
      window.removeEventListener('keydown', handleKeyDownAction);
    };
  }, [isShortcutEnabledBoolean]);

  const handleFocusAction = useCallback((): void => {
    if (blurTimeoutReference.current) {
      clearTimeout(blurTimeoutReference.current);
      blurTimeoutReference.current = null;
    }
    setIsInputFocusedBoolean(true);
  }, []);

  const handleBlurAction = useCallback((): void => {
    blurTimeoutReference.current = setTimeout(() => {
      setIsInputFocusedBoolean(false);
      blurTimeoutReference.current = null;
    }, BLUR_GRACE_DELAY_IN_MILLISECONDS_QUANTITY);
  }, []);

  useEffect(() => {
    return () => {
      if (blurTimeoutReference.current) {
        clearTimeout(blurTimeoutReference.current);
      }
    };
  }, []);

  return useMemo(
    () => ({
      inputHardwareReference,
      isInputFocusedBoolean,
      handleFocusAction,
      handleBlurAction,
    }),
    [isInputFocusedBoolean, handleFocusAction, handleBlurAction],
  );
};
