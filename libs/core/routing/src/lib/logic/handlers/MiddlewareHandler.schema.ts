/**
 * @file libs/core/routing/src/lib/logic/handlers/MiddlewareHandler.schema.ts
 * @section Routing Contracts - Edge Handler Signature
 * @description Define el contrato funcional para los manejadores perimetrales ejecutados en el
 * pipeline del Edge Runtime.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { NextRequest, NextResponse } from 'next/server';

import type { IRoutingContext } from '../../schemas/RoutingContext.schema';

/**
 * Firma de un sensor perimetral dentro del pipeline Edge.
 * Cada handler puede retornar una respuesta (cortocircuito) o `void` para continuar el flujo.
 */
export type IMiddlewareHandler = (
  incomingRequest: NextRequest,
  routingContext: IRoutingContext,
) => Promise<NextResponse | void>;
