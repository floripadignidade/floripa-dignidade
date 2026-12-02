/**
 * @file apps/content-manager-system/src/infrastructure/LexicalRichTextEditor.ts
 * @section CMS Infrastructure - Lexical Rich Text Editor Configuration
 * @description Configura el adaptador editorial Lexical estándar de Payload CMS 3.84+
 * para colecciones ricas del gestor institucional, desacoplado de la configuración raíz.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { lexicalEditor } from '@payloadcms/richtext-lexical';

/**
 * Instancia configurada del editor enriquecido Lexical para Payload CMS.
 */
export const LexicalRichTextEditor = lexicalEditor({});
