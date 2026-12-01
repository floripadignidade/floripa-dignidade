/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/GenerateDoubleOptInEmailHtml.ts
 * @section Newsletter Logic - Email Template Generation (Atom)
 * @description Generador de plantilla HTML accesible (contraste WCAG AAA) para el
 * desafío Double Opt-In, con enlace clicable directo hacia `/api/newsletter/confirm`,
 * código de verificación como respaldo y escape HTML preventivo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { INewsletterI18n } from '../../i18n/NewsletterI18n.schema';

const escapeHtmlLiteralAction = (rawInputLiteral: string): string =>
  rawInputLiteral
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Genera el cuerpo HTML del correo de confirmación Double Opt-In.
 *
 * @param dictionary - Diccionario localizado validado por `NewsletterI18nSchema`.
 * @param securityToken - Token UUID v4 de verificación.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad forense.
 * @param confirmationUrlLiteral - URL absoluta opcional hacia `/api/newsletter/confirm`.
 * @returns {string} Plantilla HTML lista para despacho vía Resend.
 */
export const GenerateDoubleOptInEmailHtml = (
  dictionary: INewsletterI18n,
  securityToken: string,
  correlationIdentifier: string,
  confirmationUrlLiteral?: string,
): string => {
  const escapedGreetingLiteral = escapeHtmlLiteralAction(dictionary.email.greetingLiteral);
  const escapedInstructionLiteral = escapeHtmlLiteralAction(dictionary.email.instructionLiteral);
  const escapedButtonLabelLiteral = escapeHtmlLiteralAction(dictionary.email.ctaButtonLiteral);
  const escapedTokenLiteral = escapeHtmlLiteralAction(securityToken);
  const escapedFooterLabelLiteral = escapeHtmlLiteralAction(dictionary.email.trackingFooterLiteral);
  const escapedCorrelationLiteral = escapeHtmlLiteralAction(correlationIdentifier);

  const actionButtonSectionHtml =
    confirmationUrlLiteral !== undefined
      ? `<div style="text-align: center; margin: 28px 0;">
          <a href="${escapeHtmlLiteralAction(confirmationUrlLiteral)}" style="display: inline-block; background-color: #003366; color: #FFFFFF; font-size: 16px; font-weight: 700; text-decoration: none; padding: 14px 28px; border-radius: 8px;">
            ${escapedButtonLabelLiteral}
          </a>
        </div>
        <p style="font-size: 12px; color: #475569; word-break: break-all;">
          ${escapeHtmlLiteralAction(confirmationUrlLiteral)}
        </p>`
      : '';

  return `
    <div style="font-family: Inter, Arial, sans-serif; padding: 40px; color: #1E293B; max-width: 600px; margin: auto; border: 1px solid #E2E8F0; background-color: #FFFFFF;">
      <h2 style="color: #003366; margin-top: 0;">Floripa Dignidade</h2>
      <p style="font-size: 16px;">${escapedGreetingLiteral}</p>
      <p style="font-size: 15px; line-height: 1.6;">${escapedInstructionLiteral}</p>
      ${actionButtonSectionHtml}
      <div style="background: #F8FAFC; color: #003366; padding: 16px; font-family: monospace; font-size: 16px; font-weight: 700; text-align: center; border-radius: 8px; border: 1px solid #CBD5E1; margin: 24px 0;">
        ${escapedTokenLiteral}
      </div>
      <hr style="border: none; border-top: 1px solid #E2E8F0; margin-top: 32px;" />
      <p style="font-size: 11px; color: #475569; text-align: center;">
        ${escapedFooterLabelLiteral} ${escapedCorrelationLiteral}
      </p>
    </div>
  `;
};
