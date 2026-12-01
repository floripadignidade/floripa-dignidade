'use client';

/**
 * @file SubscriptionInputGroup.tsx
 * @section Shared UI Foundry - Subscription Input Group
 * @description Componente especializado en la captura del correo electrónico ciudadano.
 * Fusiona el campo de entrada táctil accesible con el disparador de envío en una unidad
 * reactiva con telemetría SRE conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useCallback, useMemo } from 'react';
import { Mail } from 'lucide-react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import { GlobalActionButton } from '../../../atoms/GlobalActionButton';

const INPUT_GROUP_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'SUBSCRIPTION_INPUT_GROUP_ATOM',
);

const INPUT_FOCUSED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('INPUT_FIELD_FOCUSED');

/**
 * @interface ISubscriptionInputGroupProperties
 * @description Contrato inmutable para la parametrización de la entrada de correo.
 */
interface ISubscriptionInputGroupProperties {
  /** Referencia de registro de react-hook-form para el campo de comunicación. */
  readonly register: UseFormRegisterReturn;
  /** Indica si existe una transacción de red en curso. */
  readonly isExecutingBoolean: boolean;
  /** Indica si la validación detectó errores de formato. */
  readonly hasErrorBoolean: boolean;
  /** Texto indicativo localizado para el campo de entrada. */
  readonly placeholderLiteral: string;
  /** Etiqueta visual para el botón de envío. */
  readonly buttonLabelLiteral: string;
  /** Define el modo de visualización compacto. */
  readonly isMinimalVariantBoolean: boolean;
}

/**
 * Grupo de entrada de correo electrónico y disparador de suscripción ciudadana.
 */
export const SubscriptionInputGroup: React.FC<ISubscriptionInputGroupProperties> = ({
  register,
  isExecutingBoolean,
  hasErrorBoolean,
  placeholderLiteral,
  buttonLabelLiteral,
  isMinimalVariantBoolean,
}) => {
  const handleInputFocusAction = useCallback((): void => {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: INPUT_GROUP_MODULE_IDENTIFIER,
      operationCodeLiteral: INPUT_FOCUSED_OPERATION_CODE,
      correlationIdentifier: GenerateCorrelationIdentifier(),
      messageContentLiteral: 'Ciudadano inició interacción con el campo de correo electrónico.',
      semanticIntentTag: 'UI_INTERACTION_START',
      contextMetadataSnapshot: Object.freeze({
        visualVariantLiteral: isMinimalVariantBoolean ? 'MINIMAL' : 'STANDARD',
      }),
    });
  }, [isMinimalVariantBoolean]);

  const containerStylesLiteral = useMemo(
    () =>
      GlobalStyleClassMerger(
        'relative flex flex-col sm:flex-row gap-4 w-full transition-all duration-500',
        isMinimalVariantBoolean ? 'max-w-md' : 'max-w-2xl',
      ),
    [isMinimalVariantBoolean],
  );

  const inputStylesLiteral = useMemo(
    () =>
      GlobalStyleClassMerger(
        'w-full bg-slate-50 border-2 rounded-2xl font-bold transition-all duration-300 outline-none',
        isMinimalVariantBoolean ? 'py-3.5 pl-12 pr-4 text-sm' : 'py-5 pl-14 pr-6 text-base',
        hasErrorBoolean
          ? 'border-red-100 bg-red-50/30 text-red-900 placeholder:text-red-300 focus:border-red-300'
          : 'border-slate-100 text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:shadow-2xl focus:shadow-amber-500/5',
      ),
    [isMinimalVariantBoolean, hasErrorBoolean],
  );

  const buttonStylesLiteral = useMemo(
    () =>
      GlobalStyleClassMerger(
        'sm:w-auto font-black uppercase tracking-widest px-10',
        isMinimalVariantBoolean ? 'py-3.5 text-xs' : 'py-5 text-sm',
      ),
    [isMinimalVariantBoolean],
  );

  return (
    <div className={containerStylesLiteral}>
      <div className="relative flex-grow group">
        <div
          className={GlobalStyleClassMerger(
            'absolute left-5 top-1/2 -translate-y-1/2 transition-colors duration-300 pointer-events-none',
            hasErrorBoolean ? 'text-red-400' : 'text-slate-300 group-focus-within:text-amber-500',
          )}
          aria-hidden="true"
        >
          <Mail size={isMinimalVariantBoolean ? 18 : 22} />
        </div>

        <input
          {...register}
          type="email"
          autoComplete="email"
          disabled={isExecutingBoolean}
          placeholder={placeholderLiteral}
          aria-label={placeholderLiteral}
          onFocus={handleInputFocusAction}
          aria-invalid={hasErrorBoolean}
          className={inputStylesLiteral}
        />
      </div>

      <GlobalActionButton
        type="submit"
        visualIntentConfigurationLiteral="CONVERSION"
        isExecutionLoadingBoolean={isExecutingBoolean}
        isPolymorphicBoolean={false}
        actionIdentifierLiteral="NEWSLETTER_CONVERSION_SUBMIT"
        externalClassName={buttonStylesLiteral}
      >
        <span>{buttonLabelLiteral}</span>
      </GlobalActionButton>
    </div>
  );
};
