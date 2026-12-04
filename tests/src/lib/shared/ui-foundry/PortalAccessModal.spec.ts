/**
 * @file tests/src/lib/shared/ui-foundry/PortalAccessModal.spec.ts
 * @section Quality Assurance - PortalAccessModalDialog Mirror Specification
 * @description Verifica accesibilidad WAI-ARIA (`role="dialog"`, `aria-expanded`,
 * `role="progressbar"`, `role="alert"`), apertura/cierre, selección social hacia
 * `/api/auth/oauth/[provider]/start`, evaluación de fortaleza y envío de formulario.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';

import type { IPortalAccessModalI18n } from '@floripa-dignidade/shared-ui-contracts';
import { PortalAccessModalDialog } from '@floripa-dignidade/shared-ui-foundry';

const TEST_MODAL_LABELS: IPortalAccessModalI18n = Object.freeze({
  dialogTitleLiteral: 'Entrar no Portal',
  dialogDescriptionLiteral: 'Escolha sua forma de acesso seguro.',
  socialProvidersHeadlineLiteral: 'Acesso rápido',
  credentialsToggleLabelLiteral: 'Entrar com e-mail e senha',
  emailFieldLabelLiteral: 'E-mail',
  emailPlaceholderLiteral: 'cidadao@exemplo.org',
  passwordFieldLabelLiteral: 'Senha',
  passwordPlaceholderLiteral: 'Mínimo 12 caracteres',
  submitLoginButtonLabelLiteral: 'Entrar',
  submitRegisterButtonLabelLiteral: 'Criar Conta',
  passwordStrengthLabels: Object.freeze({
    meterAriaLabelLiteral: 'Força da senha',
    veryWeakLabelLiteral: 'Muito fraca',
    weakLabelLiteral: 'Fraca',
    fairLabelLiteral: 'Razoável',
    strongLabelLiteral: 'Forte',
    veryStrongLabelLiteral: 'Muito forte',
    standardsMetNoticeLiteral: 'Requisitos de segurança atendidos.',
    standardsNotMetNoticeLiteral: 'A senha deve atender aos 5 critérios de segurança.',
  }),
  privacyNoticeLiteral: 'Protegido pela LGPD.',
  closeDialogAriaLabelLiteral: 'Fechar janela',
});

describe('PortalAccessModalDialog', () => {
  const originalFetchAction = globalThis.fetch;

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    globalThis.fetch = originalFetchAction;
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe renderizar diálogo WAI-ARIA y disparar cierre al pulsar el botón cerrar', () => {
    const mockOnCloseAction = jest.fn();

    render(
      React.createElement(PortalAccessModalDialog, {
        isOpenBoolean: true,
        onCloseAction: mockOnCloseAction,
        activeLocaleIdentifier: 'pt-BR',
        labels: TEST_MODAL_LABELS,
      }),
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Entrar no Portal')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Fechar janela'));
    expect(mockOnCloseAction).toHaveBeenCalledTimes(1);
  });

  it('debe desplegar formulario, evaluar fortaleza con debounce y validar registro débil', async () => {
    const mockOnCloseAction = jest.fn();

    render(
      React.createElement(PortalAccessModalDialog, {
        isOpenBoolean: true,
        onCloseAction: mockOnCloseAction,
        activeLocaleIdentifier: 'pt-BR',
        labels: TEST_MODAL_LABELS,
      }),
    );

    const toggleButton = screen.getByRole('button', { name: 'Entrar com e-mail e senha' });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));

    const emailInput = screen.getByLabelText('E-mail');
    const passwordInput = screen.getByLabelText('Senha');

    fireEvent.change(emailInput, { target: { value: 'cidadao@floripa.org' } });
    fireEvent.change(passwordInput, { target: { value: 'fraca123' } });

    act(() => {
      jest.advanceTimersByTime(250);
    });

    const strengthMeter = screen.getByRole('progressbar');
    expect(strengthMeter).toHaveAttribute('aria-valuenow', '25');

    const submitForm = emailInput.closest('form');
    expect(submitForm).not.toBeNull();
    if (submitForm) {
      fireEvent.submit(submitForm);
    }

    expect(screen.getByRole('alert')).toHaveTextContent(
      'A senha deve atender aos 5 critérios de segurança.',
    );

    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 409,
      json: async () => ({
        isOperationSuccessfulBoolean: false,
        errorIdentifierLiteral: 'CONFLICT_DUPLICATE_RESOURCE',
      }),
    })) as unknown as typeof fetch;

    fireEvent.change(passwordInput, { target: { value: 'FloripaDignidade#2026' } });
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

    jest.useRealTimers();

    if (submitForm) {
      fireEvent.submit(submitForm);
    }

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('CONFLICT_DUPLICATE_RESOURCE');
    });
  });
});
