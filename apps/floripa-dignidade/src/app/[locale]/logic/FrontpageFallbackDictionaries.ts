/**
 * @file apps/floripa-dignidade/src/app/[locale]/logic/FrontpageFallbackDictionaries.ts
 * @section Frontpage Logic - Institutional In-Memory Fallback Dictionaries (Atom)
 * @description Proveedor de respaldos lingüísticos inmutables validados contra
 * `FrontpageI18nSchema` y `NewsletterSubscriptionFormI18nSchema` sin cruzar límites Nx
 * mediante rutas relativas hacia librerías externas (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Module Boundaries).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER } from '@floripa-dignidade/contracts';
import {
  type INewsletterSubscriptionFormI18n,
  NewsletterSubscriptionFormI18nSchema,
} from '@floripa-dignidade/shared-ui-contracts';

import englishFrontpageJson from '../i18n/en-US/frontpage.json';
import spanishFrontpageJson from '../i18n/es-ES/frontpage.json';
import portugueseFrontpageJson from '../i18n/pt-BR/frontpage.json';
import { FrontpageI18nSchema, type IFrontpageI18n } from '../schemas/FrontpageI18n.schema';

export interface IInMemoryFrontpageBundle {
  readonly localizedContent: IFrontpageI18n;
  readonly newsletterUi: INewsletterSubscriptionFormI18n;
}

const DEFAULT_LANGUAGE_CODE_LITERAL = DEFAULT_LOCALE_IDENTIFIER.split('-')[0] ?? 'pt';

const DEFAULT_PORTUGUESE_FRONTPAGE_BUNDLE: IInMemoryFrontpageBundle = Object.freeze({
  localizedContent: FrontpageI18nSchema.parse(portugueseFrontpageJson),
  newsletterUi: NewsletterSubscriptionFormI18nSchema.parse({
    labels: {
      inputPlaceholderLiteral: 'Seu melhor e-mail',
      submitButtonLiteral: 'Participar',
      submittingStatusLiteral: 'Enviando...',
      consentCheckboxLiteral: 'Concordo com o tratamento seguro dos meus dados conforme a LGPD.',
    },
    messages: {
      successHeadlineLiteral: 'Verifique seu e-mail!',
      successDescriptionLiteral:
        'Enviamos um link de confirmação para ativar sua participação na rede.',
      errorGenericLiteral: 'Não foi possível concluir sua inscrição agora. Tente novamente.',
    },
    validation: {
      emailRequiredLiteral: 'Informe um endereço de e-mail.',
      emailInvalidLiteral: 'Digite um endereço de e-mail válido.',
      consentRequiredLiteral: 'O consentimento de privacidade é obrigatório.',
    },
  }),
});

const FALLBACK_BUNDLES_BY_LANGUAGE: ReadonlyMap<string, IInMemoryFrontpageBundle> = new Map<
  string,
  IInMemoryFrontpageBundle
>([
  ['pt', DEFAULT_PORTUGUESE_FRONTPAGE_BUNDLE],
  [
    'es',
    Object.freeze({
      localizedContent: FrontpageI18nSchema.parse(spanishFrontpageJson),
      newsletterUi: NewsletterSubscriptionFormI18nSchema.parse({
        labels: {
          inputPlaceholderLiteral: 'Tu correo electrónico',
          submitButtonLiteral: 'Suscribirme',
          submittingStatusLiteral: 'Enviando...',
          consentCheckboxLiteral: 'Acepto el tratamiento seguro de mis datos conforme a la LGPD.',
        },
        messages: {
          successHeadlineLiteral: '¡Revisa tu correo!',
          successDescriptionLiteral:
            'Enviamos un enlace de confirmación para activar tu participación en la red.',
          errorGenericLiteral: 'No pudimos completar tu suscripción ahora. Intenta nuevamente.',
        },
        validation: {
          emailRequiredLiteral: 'Ingresa una dirección de correo electrónico.',
          emailInvalidLiteral: 'Ingresa un correo electrónico válido.',
          consentRequiredLiteral: 'El consentimiento de privacidad es obligatorio.',
        },
      }),
    }),
  ],
  [
    'en',
    Object.freeze({
      localizedContent: FrontpageI18nSchema.parse(englishFrontpageJson),
      newsletterUi: NewsletterSubscriptionFormI18nSchema.parse({
        labels: {
          inputPlaceholderLiteral: 'Your email address',
          submitButtonLiteral: 'Subscribe',
          submittingStatusLiteral: 'Submitting...',
          consentCheckboxLiteral: 'I agree to secure data processing under LGPD privacy standards.',
        },
        messages: {
          successHeadlineLiteral: 'Check your inbox!',
          successDescriptionLiteral:
            'We sent a confirmation link to activate your participation in the network.',
          errorGenericLiteral: 'Unable to complete your subscription right now. Please try again.',
        },
        validation: {
          emailRequiredLiteral: 'Please provide an email address.',
          emailInvalidLiteral: 'Please enter a valid email address.',
          consentRequiredLiteral: 'Privacy consent is mandatory.',
        },
      }),
    }),
  ],
]);

/**
 * Resuelve el respaldo lingüístico inmutable en memoria para un código BCP 47 dado.
 */
export const ResolveFrontpageInMemoryFallback = (
  requestedLocaleLiteral: string,
): IInMemoryFrontpageBundle => {
  const baseLanguageCodeLiteral =
    requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? DEFAULT_LANGUAGE_CODE_LITERAL;

  return (
    FALLBACK_BUNDLES_BY_LANGUAGE.get(baseLanguageCodeLiteral) ?? DEFAULT_PORTUGUESE_FRONTPAGE_BUNDLE
  );
};
