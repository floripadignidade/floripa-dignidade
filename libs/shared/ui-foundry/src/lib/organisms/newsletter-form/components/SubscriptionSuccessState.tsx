'use client';

/**
 * @file SubscriptionSuccessState.tsx
 * @section Shared UI Foundry - Subscription Success State
 * @description Representación visual accesible de conversión exitosa que informa
 * al ciudadano sobre el siguiente paso de verificación por correo (Double Opt-In).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React from 'react';
import { motion } from 'framer-motion';
import { MailCheck } from 'lucide-react';

/**
 * @interface ISubscriptionSuccessStateProperties
 * @description Contrato inmutable para los literales de éxito localizados.
 */
interface ISubscriptionSuccessStateProperties {
  /** Título de confirmación tras el registro inicial. */
  readonly headlineLiteral: string;
  /** Instrucción detallada para completar la verificación por correo. */
  readonly descriptionLiteral: string;
}

/**
 * Bloque visual de confirmación tras registrar una solicitud de suscripción.
 *
 * @param propertiesSnapshot - Literales localizados inyectados por el orquestador.
 * @returns {React.ReactElement} Estado visual accesible de éxito.
 */
export const SubscriptionSuccessState: React.FC<ISubscriptionSuccessStateProperties> = ({
  headlineLiteral,
  descriptionLiteral,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="flex flex-col items-center text-center p-8 bg-amber-50/30 rounded-[2rem] border border-amber-100/50"
      role="status"
      aria-live="polite"
    >
      <div
        className="w-20 h-20 bg-amber-500 text-white rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-amber-500/20 rotate-3"
        aria-hidden="true"
      >
        <MailCheck size={40} strokeWidth={2.5} />
      </div>

      <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tighter uppercase">
        {headlineLiteral}
      </h3>

      <p className="text-lg text-slate-600 font-medium leading-relaxed max-w-sm">
        {descriptionLiteral}
      </p>

      <div className="mt-8 flex gap-2" aria-hidden="true">
        <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
        <div className="w-2 h-2 rounded-full bg-amber-200" />
        <div className="w-2 h-2 rounded-full bg-amber-100" />
      </div>
    </motion.div>
  );
};
