/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/logic/ResolveDefaultAccessModalLabels.ts
 * @section Shared UI Foundry - Access Modal Default Labels Resolver (Atom)
 * @description Resuelve de forma pura e inmutable el diccionario localizado por defecto
 * para el modal de acceso ciudadano (`PortalAccessModalDialog`) a partir de la etiqueta
 * configurada en la cabecera.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPortalAccessModalI18n } from '@floripa-dignidade/shared-ui-contracts';

/**
 * Construye el conjunto inmutable de etiquetas del diálogo de acceso ciudadano.
 *
 * @param authModalTriggerLabel - Texto localizado del disparador de acceso en cabecera.
 * @returns {IPortalAccessModalI18n} Diccionario validado listo para `PortalAccessModalDialog`.
 */
export const ResolveDefaultAccessModalLabels = (
  authModalTriggerLabel: string,
): IPortalAccessModalI18n =>
  Object.freeze({
    dialogTitleLiteral: authModalTriggerLabel,
    dialogDescriptionLiteral:
      'Acesse ou registre-se para auditar dados nominais, baixar relatórios e participar.',
    socialProvidersHeadlineLiteral: 'Entrada rápida com um clique',
    credentialsToggleLabelLiteral: 'Ou acesse com email e senha',
    emailFieldLabelLiteral: 'Email institucional ou cidadão',
    emailPlaceholderLiteral: 'seu.email@exemplo.com',
    passwordFieldLabelLiteral: 'Senha de acesso',
    passwordPlaceholderLiteral: 'Mínimo de 12 caracteres',
    submitLoginButtonLabelLiteral: 'Entrar na Plataforma',
    submitRegisterButtonLabelLiteral: 'Criar Perfil Cidadão',
    passwordStrengthLabels: Object.freeze({
      meterAriaLabelLiteral: 'Medidor de força da senha',
      veryWeakLabelLiteral: 'Muito fraca',
      weakLabelLiteral: 'Fraca',
      fairLabelLiteral: 'Razoável',
      strongLabelLiteral: 'Forte',
      veryStrongLabelLiteral: 'Muito forte',
      standardsMetNoticeLiteral: 'Requisitos de segurança atendidos',
      standardsNotMetNoticeLiteral: 'Mínimo de 12 caracteres, maiúsculas, números e símbolos',
    }),
    privacyNoticeLiteral:
      'Seus dados são protegidos sob a LGPD (Lei 13.709/2018). Nunca compartilhamos suas credenciais.',
    closeDialogAriaLabelLiteral: 'Fechar diálogo de acesso',
  });
