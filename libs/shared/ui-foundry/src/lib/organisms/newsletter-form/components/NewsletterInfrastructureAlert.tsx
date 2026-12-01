'use client';

/**
 * @file NewsletterInfrastructureAlert.tsx
 * @section Shared UI Foundry - Newsletter Infrastructure Alert
 * @description Componente encargado de reportar visualmente fallos en la capa
 * de datos o errores de red durante el flujo de suscripción. Implementa
 * accesibilidad WAI-ARIA (`role="alert"`) y emite telemetría SRE conforme a
 * `TelemetrySignalSchema` evitando duplicados consecutivos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

const ATOM_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'NEWSLETTER_INFRASTRUCTURE_ALERT_ATOM',
);

const INFRASTRUCTURE_ERROR_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INFRASTRUCTURE_ERROR_DISPLAYED',
);

/**
 * @interface INewsletterInfrastructureAlertProperties
 * @description Contrato inmutable para la visualización de fallos técnicos.
 */
interface INewsletterInfrastructureAlertProperties {
  /** Literal descriptivo localizado del error capturado por el orquestador o gateway. */
  readonly errorLiteral: string | null;
}

/**
 * Renderiza la alerta visual accesible ante fallos de red o gateway en el boletín.
 *
 * @param propertiesSnapshot - Mensaje localizado del error activo o `null`.
 * @returns {React.ReactElement} Bloque de alerta animado, accesible y auditado.
 */
export const NewsletterInfrastructureAlert: React.FC<INewsletterInfrastructureAlertProperties> = ({
  errorLiteral,
}) => {
  const lastEmittedErrorReference = useRef<string | null>(null);

  useEffect(() => {
    if (!errorLiteral) {
      lastEmittedErrorReference.current = null;
      return;
    }

    if (lastEmittedErrorReference.current === errorLiteral) {
      return;
    }
    lastEmittedErrorReference.current = errorLiteral;

    const occurrenceTimestampISO = new Date().toISOString();

    void EmitTelemetrySignal({
      occurrenceTimestampISO,
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
      operationCodeLiteral: INFRASTRUCTURE_ERROR_OPERATION_CODE,
      correlationIdentifier: GenerateCorrelationIdentifier(),
      messageContentLiteral: `Feedback de error presentado al ciudadano: [${errorLiteral}]`,
      semanticIntentTag: 'UI_ERROR_VISIBILITY',
      contextMetadataSnapshot: Object.freeze({
        errorDescriptionLiteral: errorLiteral,
        timestampISO: occurrenceTimestampISO,
      }),
    });
  }, [errorLiteral]);

  return (
    <AnimatePresence mode="wait">
      {errorLiteral && (
        <motion.div
          key="infrastructure-alert"
          initial={{ opacity: 0, y: -10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="flex items-center gap-4 p-5 text-sm text-red-700 bg-red-50 rounded-2xl border border-red-100 shadow-sm"
          role="alert"
          aria-live="assertive"
        >
          <div className="flex-shrink-0 text-red-500">
            <AlertCircle size={20} strokeWidth={2.5} aria-hidden="true" />
          </div>

          <span className="font-bold uppercase tracking-tight leading-tight">{errorLiteral}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
