/**
 * @file apps/content-manager-system/src/app/(payload)/api/graphql/route.ts
 * @section CMS Infrastructure - GraphQL Engine Orchestrator
 * @description Endpoint POST oficial para consultas y mutaciones GraphQL en Payload CMS 3.84+.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GRAPHQL_POST } from '@payloadcms/next/routes';

import payloadConfigurationReference from '../../../../payload.config';

export const POST = GRAPHQL_POST(payloadConfigurationReference);
