'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/molecules/PortalAccessModalDialog.tsx
 * @section Shared UI Foundry - Portal Access Modal Dialog (Molecule)
 * @description Modal accesible de acceso ciudadano (W3C WCAG 2.2 AAA sobre `@radix-ui/react-dialog`)
 * que integra acceso rápido de un clic con proveedores sociales/cívicos (Google, Apple,
 * Facebook/Meta, gov.br vía `/api/auth/oauth/[provider]/start`) y formulario desplegable
 * de ingreso/registro por correo y contraseña (`/api/auth/login` y `/api/auth/register`)
 * con medidor de fortaleza (`EvaluatePasswordStrength`) y telemetría SRE sin PII.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import * as Dialog from '@radix-ui/react-dialog';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Globe,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';

import type { IPortalAccessModalProperties } from '@floripa-dignidade/shared-ui-contracts';
import {
  EvaluatePasswordStrength,
  type IPasswordStrengthEvaluationResult,
  type TPasswordStrengthTierLiteral,
} from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { GlobalActionButton } from '../atoms/GlobalActionButton';
import {
  SubmitPortalCredentialsAction,
  type TCredentialsSubmissionModeLiteral,
} from './logic/PortalAccessModalActions';

const MODAL_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('PORTAL_ACCESS_MODAL_UI');
const MODAL_OPENED_OPERATION_CODE = OperationCodeSchema.parse('ACCESS_MODAL_OPENED');
const MODAL_SUBMIT_OPERATION_CODE = OperationCodeSchema.parse('ACCESS_MODAL_FORM_SUBMITTED');
const OAUTH_CLICKED_OPERATION_CODE = OperationCodeSchema.parse('ACCESS_MODAL_OAUTH_SELECTED');

const DEBOUNCE_TIMER_DELAY_MILLISECONDS_QUANTITY = 200;

const STRENGTH_BAR_COLOR_MAPPING: Readonly<Record<TPasswordStrengthTierLiteral, string>> =
  Object.freeze({
    VERY_WEAK: 'bg-red-500',
    WEAK: 'bg-red-500',
    FAIR: 'bg-amber-500',
    STRONG: 'bg-blue-600',
    VERY_STRONG: 'bg-emerald-600',
  });

/**
 * Diálogo modal accesible de autenticación y registro cívico del portal ciudadano.
 *
 * @param propertiesSnapshot - Estado de apertura, manejador de cierre, locale y diccionario UI.
 * @returns {React.JSX.Element} Diálogo modal accesible conforme a WCAG 2.2 AAA.
 */
export const PortalAccessModalDialog: React.FC<IPortalAccessModalProperties> = ({
  isOpenBoolean,
  onCloseAction,
  activeLocaleIdentifier,
  labels,
}) => {
  const [isCredentialsFormExpandedBoolean, setIsCredentialsFormExpandedBoolean] =
    useState<boolean>(false);
  const [submissionModeLiteral, setSubmissionModeLiteral] =
    useState<TCredentialsSubmissionModeLiteral>('LOGIN');
  const [emailInputLiteral, setEmailInputLiteral] = useState<string>('');
  const [passwordInputLiteral, setPasswordInputLiteral] = useState<string>('');
  const [isSubmittingBoolean, setIsSubmittingBoolean] = useState<boolean>(false);
  const [submissionErrorCodeLiteral, setSubmissionErrorCodeLiteral] = useState<string | null>(null);
  const [debouncedPasswordEvaluation, setDebouncedPasswordEvaluation] =
    useState<IPasswordStrengthEvaluationResult>(() => EvaluatePasswordStrength(''));

  const reactInstanceIdentifier = useId();
  const strengthMeterElementIdentifier = `password-strength-${reactInstanceIdentifier}`;

  useEffect(() => {
    if (isOpenBoolean) {
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: MODAL_MODULE_IDENTIFIER,
        operationCodeLiteral: MODAL_OPENED_OPERATION_CODE,
        correlationIdentifier: ResolveCorrelationIdentifier(),
        messageContentLiteral: 'Diálogo de acceso ciudadano abierto.',
        semanticIntentTag: 'UI_AUTH_MODAL_OPENED',
        contextMetadataSnapshot: Object.freeze({ activeLocaleIdentifier }),
      });
    }
  }, [activeLocaleIdentifier, isOpenBoolean]);

  useEffect(() => {
    const timerHandle = setTimeout(() => {
      setDebouncedPasswordEvaluation(EvaluatePasswordStrength(passwordInputLiteral));
    }, DEBOUNCE_TIMER_DELAY_MILLISECONDS_QUANTITY);

    return () => {
      clearTimeout(timerHandle);
    };
  }, [passwordInputLiteral]);

  const handleOAuthSelectionAction = useCallback(
    (providerIdentifierLiteral: string) => {
      const correlationIdentifier = ResolveCorrelationIdentifier();
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: MODAL_MODULE_IDENTIFIER,
        operationCodeLiteral: OAUTH_CLICKED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Proveedor social o cívico seleccionado: [${providerIdentifierLiteral}].`,
        semanticIntentTag: 'UI_OAUTH_PROVIDER_SELECTED',
        contextMetadataSnapshot: Object.freeze({
          providerIdentifierLiteral,
          activeLocaleIdentifier,
        }),
      });

      globalThis.location.assign(
        `/api/auth/oauth/${providerIdentifierLiteral.toLowerCase()}/start?locale=${encodeURIComponent(activeLocaleIdentifier)}`,
      );
    },
    [activeLocaleIdentifier],
  );

  const handleSubmitCredentialsAction = useCallback(
    async (formEvent: React.FormEvent<HTMLFormElement>): Promise<void> => {
      formEvent.preventDefault();
      if (isSubmittingBoolean) {
        return;
      }

      if (
        submissionModeLiteral === 'REGISTER' &&
        !debouncedPasswordEvaluation.meetsSecurityStandardsBoolean
      ) {
        setSubmissionErrorCodeLiteral(labels.passwordStrengthLabels.standardsNotMetNoticeLiteral);
        return;
      }

      const correlationIdentifier = ResolveCorrelationIdentifier();
      setSubmissionErrorCodeLiteral(null);
      setIsSubmittingBoolean(true);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: MODAL_MODULE_IDENTIFIER,
        operationCodeLiteral: MODAL_SUBMIT_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'Envío de credenciales locales desde el diálogo de acceso.',
        semanticIntentTag: 'UI_LOCAL_CREDENTIALS_SUBMITTED',
        contextMetadataSnapshot: Object.freeze({
          submissionModeLiteral,
          hasValidLengthBoolean: debouncedPasswordEvaluation.hasMinimumLengthBoolean,
          meetsSecurityStandardsBoolean: debouncedPasswordEvaluation.meetsSecurityStandardsBoolean,
          activeLocaleIdentifier,
        }),
      });

      const submissionResult = await SubmitPortalCredentialsAction({
        modeLiteral: submissionModeLiteral,
        emailAddressLiteral: emailInputLiteral,
        passwordLiteral: passwordInputLiteral,
        activeLocaleIdentifier,
        correlationIdentifier,
      });

      setIsSubmittingBoolean(false);

      if (!submissionResult.isOperationSuccessfulBoolean || !submissionResult.redirectPathLiteral) {
        setSubmissionErrorCodeLiteral(
          submissionResult.errorIdentifierLiteral ?? 'AUTH_SUBMISSION_REJECTED',
        );
        return;
      }

      onCloseAction();
      globalThis.location.assign(submissionResult.redirectPathLiteral);
    },
    [
      activeLocaleIdentifier,
      debouncedPasswordEvaluation,
      emailInputLiteral,
      isSubmittingBoolean,
      labels.passwordStrengthLabels.standardsNotMetNoticeLiteral,
      onCloseAction,
      passwordInputLiteral,
      submissionModeLiteral,
    ],
  );

  const strengthColorClassLiteral =
    STRENGTH_BAR_COLOR_MAPPING[debouncedPasswordEvaluation.tierLiteral];

  const strengthTierLabelLiteral = useMemo(() => {
    const tierLabelsMapping: Readonly<Record<TPasswordStrengthTierLiteral, string>> = Object.freeze(
      {
        VERY_WEAK: labels.passwordStrengthLabels.veryWeakLabelLiteral,
        WEAK: labels.passwordStrengthLabels.weakLabelLiteral,
        FAIR: labels.passwordStrengthLabels.fairLabelLiteral,
        STRONG: labels.passwordStrengthLabels.strongLabelLiteral,
        VERY_STRONG: labels.passwordStrengthLabels.veryStrongLabelLiteral,
      },
    );
    return tierLabelsMapping[debouncedPasswordEvaluation.tierLiteral];
  }, [debouncedPasswordEvaluation.tierLiteral, labels.passwordStrengthLabels]);

  return (
    <Dialog.Root open={isOpenBoolean} onOpenChange={(open) => !open && onCloseAction()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 focus:outline-none sm:p-8">
          <header className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-600">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Floripa Dignidade</span>
              </div>
              <Dialog.Title className="font-display text-2xl font-black text-slate-900">
                {labels.dialogTitleLiteral}
              </Dialog.Title>
              <Dialog.Description className="text-sm text-slate-600">
                {labels.dialogDescriptionLiteral}
              </Dialog.Description>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                className="min-h-[44px] min-w-[44px] rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label={labels.closeDialogAriaLabelLiteral}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </header>

          <div className="mt-6 space-y-6">
            <section aria-label={labels.socialProvidersHeadlineLiteral} className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {labels.socialProvidersHeadlineLiteral}
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleOAuthSelectionAction('GOOGLE')}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <Globe className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthSelectionAction('APPLE')}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-900 bg-slate-900 px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <ShieldCheck className="h-4 w-4 text-white" aria-hidden="true" />
                  <span>Apple ID</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthSelectionAction('FACEBOOK')}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-blue-600 bg-blue-600 px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <Globe className="h-4 w-4 text-white" aria-hidden="true" />
                  <span>Facebook</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthSelectionAction('GOV_BR')}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-500 bg-amber-50 px-4 text-xs font-extrabold text-navy-950 shadow-sm transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  <span>gov.br (OIDC)</span>
                </button>
              </div>
            </section>

            <div className="border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() =>
                  setIsCredentialsFormExpandedBoolean(!isCredentialsFormExpandedBoolean)
                }
                className="flex min-h-[44px] w-full items-center justify-between py-1 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-expanded={isCredentialsFormExpandedBoolean}
              >
                <span>{labels.credentialsToggleLabelLiteral}</span>
                {isCredentialsFormExpandedBoolean ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {isCredentialsFormExpandedBoolean && (
                <form
                  onSubmit={(formEvent) => {
                    void handleSubmitCredentialsAction(formEvent);
                  }}
                  className="mt-4 space-y-4 animate-in fade-in duration-150"
                >
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmissionModeLiteral('LOGIN');
                        setSubmissionErrorCodeLiteral(null);
                      }}
                      className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        submissionModeLiteral === 'LOGIN'
                          ? 'bg-white text-navy-950 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {labels.submitLoginButtonLabelLiteral}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmissionModeLiteral('REGISTER');
                        setSubmissionErrorCodeLiteral(null);
                      }}
                      className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        submissionModeLiteral === 'REGISTER'
                          ? 'bg-white text-navy-950 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {labels.submitRegisterButtonLabelLiteral}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="portal-auth-email"
                      className="block text-xs font-bold text-slate-700"
                    >
                      {labels.emailFieldLabelLiteral}
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="portal-auth-email"
                        type="email"
                        required
                        value={emailInputLiteral}
                        onChange={(changeEvent) => setEmailInputLiteral(changeEvent.target.value)}
                        placeholder={labels.emailPlaceholderLiteral}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="portal-auth-password"
                      className="block text-xs font-bold text-slate-700"
                    >
                      {labels.passwordFieldLabelLiteral}
                    </label>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="portal-auth-password"
                        type="password"
                        required
                        value={passwordInputLiteral}
                        onChange={(changeEvent) =>
                          setPasswordInputLiteral(changeEvent.target.value)
                        }
                        placeholder={labels.passwordPlaceholderLiteral}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>

                    {passwordInputLiteral.length > 0 && (
                      <div className="mt-2 space-y-1.5" aria-live="polite">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                          <span>{labels.passwordStrengthLabels.meterAriaLabelLiteral}:</span>
                          <span className="font-bold">{strengthTierLabelLiteral}</span>
                        </div>
                        <div
                          id={strengthMeterElementIdentifier}
                          role="progressbar"
                          aria-valuenow={debouncedPasswordEvaluation.strengthPercentageNumeric}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                        >
                          <div
                            className={`h-full transition-all duration-300 ${strengthColorClassLiteral}`}
                            style={{
                              width: `${debouncedPasswordEvaluation.strengthPercentageNumeric}%`,
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {debouncedPasswordEvaluation.meetsSecurityStandardsBoolean ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {labels.passwordStrengthLabels.standardsMetNoticeLiteral}
                            </span>
                          ) : (
                            labels.passwordStrengthLabels.standardsNotMetNoticeLiteral
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  {submissionErrorCodeLiteral !== null && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      {submissionErrorCodeLiteral}
                    </p>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <GlobalActionButton
                      visualIntentConfigurationLiteral="CONVERSION"
                      isPolymorphicBoolean={false}
                      isExecutionLoadingBoolean={isSubmittingBoolean}
                      externalClassName="w-full text-xs font-bold py-2.5"
                    >
                      <span>
                        {submissionModeLiteral === 'REGISTER'
                          ? labels.submitRegisterButtonLabelLiteral
                          : labels.submitLoginButtonLabelLiteral}
                      </span>
                    </GlobalActionButton>
                  </div>
                </form>
              )}
            </div>

            <footer className="border-t border-slate-100 pt-3">
              <p className="text-[11px] leading-relaxed text-slate-400">
                {labels.privacyNoticeLiteral}
              </p>
            </footer>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
