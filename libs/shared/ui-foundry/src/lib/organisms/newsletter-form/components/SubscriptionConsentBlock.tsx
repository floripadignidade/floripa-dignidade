'use client';

/**
 * @file SubscriptionConsentBlock.tsx
 * @section Shared UI Foundry - Subscription Consent Block
 * @description Componente de cumplimiento legal encargado de capturar el consentimiento
 * de privacidad (LGPD) y mostrar errores de validación del formulario de suscripción.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, LGPD y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';

/**
 * @interface ISubscriptionConsentBlockProperties
 * @description Contrato inmutable para la gestión de consentimiento LGPD y errores.
 */
interface ISubscriptionConsentBlockProperties {
  /** Referencia de registro de react-hook-form para el campo booleano. */
  readonly register: UseFormRegisterReturn;
  /** Etiqueta descriptiva de la política de privacidad. */
  readonly labelLiteral: string;
  /** Mensaje de error específico del campo de consentimiento. */
  readonly validationErrorLiteral: string;
  /** Indica si el campo de correo posee errores activos. */
  readonly hasEmailErrorBoolean: boolean;
  /** Literal localizado para el error de formato de correo. */
  readonly emailInvalidLiteral: string;
}

/**
 * Bloque accesible para captura de consentimiento LGPD y reporte visual de errores.
 *
 * @param propertiesSnapshot - Configuración de control y literales localizados.
 * @returns {React.ReactElement} Bloque de consentimiento validado.
 */
export const SubscriptionConsentBlock: React.FC<ISubscriptionConsentBlockProperties> = ({
  register,
  labelLiteral,
  validationErrorLiteral,
  hasEmailErrorBoolean,
  emailInvalidLiteral,
}) => {
  const isAnyErrorVisibleBoolean = hasEmailErrorBoolean || Boolean(validationErrorLiteral);

  return (
    <div className="flex flex-col gap-3 transition-all duration-300">
      <label className="flex items-start gap-3 cursor-pointer group select-none">
        <div className="relative flex items-center mt-1">
          <input
            {...register}
            type="checkbox"
            className="peer appearance-none w-5 h-5 border-2 border-slate-200 rounded-md bg-white checked:bg-amber-500 checked:border-amber-500 transition-all duration-300 outline-none focus-visible:ring-4 focus-visible:ring-amber-500/20"
          />
          <ShieldCheck
            size={14}
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-300 pointer-events-none"
          />
        </div>

        <span
          className={GlobalStyleClassMerger(
            'text-sm font-medium transition-colors duration-300',
            validationErrorLiteral ? 'text-red-600' : 'text-slate-500 group-hover:text-slate-700',
          )}
        >
          {labelLiteral}
        </span>
      </label>

      <div className="min-h-[20px]">
        <AnimatePresence mode="wait">
          {isAnyErrorVisibleBoolean && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              role="alert"
              aria-live="polite"
              className="flex items-center gap-2 text-xs font-bold text-red-600 uppercase tracking-tight"
            >
              <AlertCircle size={14} aria-hidden="true" />
              <span>{hasEmailErrorBoolean ? emailInvalidLiteral : validationErrorLiteral}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
