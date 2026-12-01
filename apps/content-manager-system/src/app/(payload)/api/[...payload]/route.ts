/**
 * @file apps/content-manager-system/src/app/(payload)/api/[...payload]/route.ts
 * @section CMS Infrastructure - REST API Orchestrator
 * @description Manejador universal para las peticiones REST de Payload CMS 3.84+,
 * exponiendo dinámicamente los endpoints de colecciones y autenticación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  REST_DELETE,
  REST_GET,
  REST_OPTIONS,
  REST_PATCH,
  REST_POST,
} from '@payloadcms/next/routes';

import payloadConfigurationReference from '../../../../payload.config';

export const GET = REST_GET(payloadConfigurationReference);
export const POST = REST_POST(payloadConfigurationReference);
export const PATCH = REST_PATCH(payloadConfigurationReference);
export const DELETE = REST_DELETE(payloadConfigurationReference);
export const OPTIONS = REST_OPTIONS(payloadConfigurationReference);
