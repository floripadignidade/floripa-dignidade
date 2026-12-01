/// <reference types="next" />
/// <reference types="next/image-types/global" />

/**
 * @file apps/content-manager-system/next-env.d.ts
 * @section CMS Infrastructure - Global Ambient Declarations
 * @description Manifiesto de declaraciones ambientales para el módulo de Payload CMS.
 * Proporciona el mapa de tipos para activos estáticos (CSS, SVG, Multimedia)
 * y variables de entorno del proceso Node.js en Next.js 16 y TypeScript 5.9+.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Calidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @section 1. Estrategia de Declaración Dual para Estilos CSS
 */
declare module '*.css';

declare module '*.module.css' {
  const contentStyleClassesMap: Record<string, string>;
  export default contentStyleClassesMap;
}

/**
 * @section 2. Soporte Vectorial (SVG)
 */
declare module '*.svg' {
  export const ReactComponent: (
    propertiesSnapshot: import('react').SVGProps<SVGSVGElement> & {
      readonly title?: string;
    },
  ) => import('react').ReactElement;

  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

/**
 * @section 3. Soporte Multimedia e Imágenes Binarias
 */
declare module '*.png' {
  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

declare module '*.jpg' {
  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

declare module '*.jpeg' {
  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

declare module '*.webp' {
  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

declare module '*.avif' {
  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

declare module '*.ico' {
  const contentAssetPathLiteral: string;
  export default contentAssetPathLiteral;
}

/**
 * @section 4. Extensión del Espacio de Nombres de Entorno Node.js
 */
declare namespace NodeJS {
  /* eslint-disable @typescript-eslint/naming-convention */
  interface ProcessEnv {
    readonly NODE_ENV: 'development' | 'production' | 'test';
    readonly PAYLOAD_CONFIG_PATH?: string;
    readonly NEXT_PUBLIC_SITE_URL?: string;
    readonly PORTAL_PUBLIC_URL?: string;
    readonly NEXT_PUBLIC_PORTAL_URL?: string;
    readonly DATABASE_URL?: string;
    readonly PAYLOAD_SECRET?: string;
  }
  /* eslint-enable @typescript-eslint/naming-convention */
}
