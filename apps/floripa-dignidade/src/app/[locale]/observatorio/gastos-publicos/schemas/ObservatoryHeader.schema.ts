/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/schemas/ObservatoryHeader.schema.ts
 * @section Observatory Contracts - Observatory Header Schema (Atom)
 * @description Define el contrato Zod inmutable para la validación de propiedades
 * del componente `ObservatoryHeader`, incluyendo control explícito de permiso de
 * exportación según la matriz RBAC del Observatorio.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name ObservatoryHeaderPropertiesSchema
 * @description Contrato Zod inmutable para las propiedades de entrada de `ObservatoryHeader`.
 */
export const ObservatoryHeaderPropertiesSchema = z
  .object({
    /** Título institucional localizado del observatorio de cuentas públicas. */
    titleLiteral: z.string().trim().min(1),

    /** Descripción localizada de auditoría ciudadana y transparencia activa. */
    descriptionLiteral: z.string().trim().min(1),

    /** Etiqueta localizada para el disparador de exportación de reportes. */
    exportActionLabelLiteral: z.string().trim().min(1),

    /** Habilita o restringe la exportación según el rol de sesión verificado en servidor. */
    isExportAllowedBoolean: z.boolean().optional(),

    /** Aviso localizado exhibido cuando la exportación está restringida a cuentas verificadas. */
    restrictedExportHintLiteral: z.string().trim().min(1).optional(),

    /** Callback opcional invocado tras registrar la intención de exportación. */
    onExportAction: z.function().args().returns(z.void()).optional(),
  })
  .readonly();

export type IObservatoryHeaderProperties = z.input<typeof ObservatoryHeaderPropertiesSchema>;
