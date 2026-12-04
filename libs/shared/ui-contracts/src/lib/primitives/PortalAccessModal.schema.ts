/**
 * @file libs/shared/ui-contracts/src/lib/primitives/PortalAccessModal.schema.ts
 * @section Shared UI Contracts - Portal Access Modal Contracts
 * @description Contratos Zod inmutables para el modal accesible de inicio de sesión
 * y registro cívico (`PortalAccessModalDialog`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const createLiteralSchema = (descriptionLiteral: string) =>
  z.string().trim().min(1).describe(descriptionLiteral);

/**
 * Contrato de internacionalización para textos y etiquetas del modal de acceso.
 */
export const PortalAccessModalI18nSchema = z
  .object({
    dialogTitleLiteral: createLiteralSchema('Título del diálogo de acceso.'),
    dialogDescriptionLiteral: createLiteralSchema('Descripción explicativa del acceso ciudadano.'),
    socialProvidersHeadlineLiteral: createLiteralSchema('Título de acceso rápido con un clic.'),
    credentialsToggleLabelLiteral: createLiteralSchema(
      'Texto del botón para desplegar formulario de correo.',
    ),
    emailFieldLabelLiteral: createLiteralSchema('Etiqueta del campo de correo electrónico.'),
    emailPlaceholderLiteral: createLiteralSchema('Placeholder del correo electrónico.'),
    passwordFieldLabelLiteral: createLiteralSchema('Etiqueta del campo de contraseña.'),
    passwordPlaceholderLiteral: createLiteralSchema('Placeholder de la contraseña.'),
    submitLoginButtonLabelLiteral: createLiteralSchema('Botón para enviar inicio de sesión.'),
    submitRegisterButtonLabelLiteral: createLiteralSchema('Botón para registrarse.'),
    passwordStrengthLabels: z
      .object({
        meterAriaLabelLiteral: createLiteralSchema('Etiqueta ARIA de la barra de fortaleza.'),
        veryWeakLabelLiteral: createLiteralSchema('Texto fortaleza muy débil.'),
        weakLabelLiteral: createLiteralSchema('Texto fortaleza débil.'),
        fairLabelLiteral: createLiteralSchema('Texto fortaleza regular.'),
        strongLabelLiteral: createLiteralSchema('Texto fortaleza fuerte.'),
        veryStrongLabelLiteral: createLiteralSchema('Texto fortaleza muy fuerte.'),
        standardsMetNoticeLiteral: createLiteralSchema(
          'Aviso de requisitos de seguridad cumplidos.',
        ),
        standardsNotMetNoticeLiteral: createLiteralSchema('Aviso de requisitos pendientes.'),
      })
      .readonly(),
    privacyNoticeLiteral: createLiteralSchema('Aviso de privacidad y protección de datos LGPD.'),
    closeDialogAriaLabelLiteral: createLiteralSchema(
      'Etiqueta accesible del botón cerrar diálogo.',
    ),
  })
  .readonly();

export type IPortalAccessModalI18n = z.infer<typeof PortalAccessModalI18nSchema>;

/**
 * Propiedades de entrada para `PortalAccessModalDialog`.
 * Se define de forma autónoma sin acoplar atributos de polimorfismo innecesarios.
 */
export const PortalAccessModalPropertiesSchema = z
  .object({
    isOpenBoolean: z.boolean().describe('Indica si el diálogo está abierto.'),
    onCloseAction: z
      .function()
      .args()
      .returns(z.void())
      .describe('Callback invocado al cerrar el diálogo.'),
    activeLocaleIdentifier: z.string().trim().min(2).max(16).describe('Locale BCP 47 activo.'),
    labels: PortalAccessModalI18nSchema.describe('Diccionario localizado del modal de acceso.'),
    externalClassName: z.string().optional().describe('Clase CSS opcional externa.'),
  })
  .readonly();

export type IPortalAccessModalProperties = z.infer<typeof PortalAccessModalPropertiesSchema>;
