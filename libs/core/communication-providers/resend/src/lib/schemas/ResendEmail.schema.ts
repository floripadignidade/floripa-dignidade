/**
 * @file libs/core/communication-providers/resend/src/lib/schemas/ResendEmail.schema.ts
 * @section Resend Provider - Email Structural Contracts
 * @description Contratos Zod inmutables para la configuración de credenciales y el despacho
 * de correos electrónicos transaccionales a través del proveedor Resend.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const EmailAddressValidatorSchema = z.string().email();

const validateResendSenderAddressAction = (senderAddressLiteral: string): boolean => {
  if (EmailAddressValidatorSchema.safeParse(senderAddressLiteral).success) {
    return true;
  }

  const angleBracketMatch = /^([^<>]+?)\s*<([^<>]+)>$/.exec(senderAddressLiteral);
  if (!angleBracketMatch?.[1] || !angleBracketMatch[2]) {
    return false;
  }

  return (
    angleBracketMatch[1].trim().length > 0 &&
    EmailAddressValidatorSchema.safeParse(angleBracketMatch[2].trim()).success
  );
};

/** Esquema de configuración técnica del proveedor Resend. */
export const ResendConfigurationSchema = z
  .object({
    securityApiKeySecret: z
      .string()
      .trim()
      .startsWith('re_', { message: 'LA_CLAVE_RESEND_DEBE_INICIAR_CON_re_' })
      .min(10, { message: 'LA_CLAVE_RESEND_DEBE_CONTENER_AL_MENOS_10_CARACTERES' })
      .describe('Token de autorización oficial del proveedor Resend.'),

    defaultFromAddressLiteral: z
      .string()
      .trim()
      .refine(validateResendSenderAddressAction, {
        message: 'DIRECCION_REMITENTE_RESEND_INVALIDA',
      })
      .describe(
        'Dirección de correo remitente autorizada por DNS (correo puro o formato RFC "Nombre <correo>").',
      ),
  })
  .describe('Configuración de autenticación y remitente para el proveedor Resend.')
  .readonly();

/** Esquema de carga útil para una transmisión de correo transaccional. */
export const TransactionalEmailPayloadSchema = z
  .object({
    targetRecipientAddressLiteral: z
      .string()
      .trim()
      .email({ message: 'CORREO_DESTINATARIO_INVALIDO' })
      .describe('Dirección de correo electrónico del ciudadano o entidad destinataria.'),

    emailSubjectLiteral: z
      .string()
      .trim()
      .min(5, { message: 'ASUNTO_CORREO_DEMASIADO_CORTO' })
      .max(200, { message: 'ASUNTO_CORREO_EXCEDE_200_CARACTERES' })
      .describe('Asunto legible del correo electrónico transaccional.'),

    emailHtmlContentLiteral: z
      .string()
      .min(10, { message: 'CONTENIDO_HTML_CORREO_DEMASIADO_CORTO' })
      .describe('Cuerpo HTML renderizado del mensaje transaccional.'),

    trackingCategoryIdentifier: z
      .string()
      .trim()
      .min(1, { message: 'CATEGORIA_TRAZABILIDAD_VACIA' })
      .default('GENERAL_NOTIFICATION')
      .describe('Etiqueta técnica para clasificación de trazas en Resend.'),
  })
  .describe('Carga útil validada para el envío de un correo transaccional.')
  .readonly();

export type IResendConfiguration = z.infer<typeof ResendConfigurationSchema>;
export type ITransactionalEmailPayload = z.infer<typeof TransactionalEmailPayloadSchema>;
