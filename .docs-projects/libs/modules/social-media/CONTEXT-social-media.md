# CONTEXT-social-media — Núcleo Contractual de Difusión en Redes Sociales (`libs/modules/social-media`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/social-media`
- **Archivo conceptual:** `.docs-projects/libs/modules/social-media/CONTEXT-social-media.md`
- **Paquete:** `@floripa-dignidade/social-media` (`v1.1.0` sincronizada en `package.json` y
  `MODULE_SOCIAL_MEDIA_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/social-media --parallel=1`
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-03
  (`03_inteligencia_territorial_y_registro_ciudadano.md`), ISO/IEC 11179, ISO/IEC 25010.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer los contratos Zod inmutables, puerto hexagonal
  (`ISocialMediaProvider`) y registro congelado de plataformas (`SOCIAL_MEDIA_PLATFORMS`) para la
  futura difusión editorial institucional en Facebook, Instagram y Threads (**Stub Contractual
  Documentado**).
- **Lo que SÍ hace:**
  - Define y exporta nominalmente `SocialMediaPlatformSchema`, `SocialMediaPublicationStatusSchema`,
    `SocialMediaPostSchema` (`.readonly()`, validación HTTPS y rutas internas seguras),
    `ISocialMediaProvider` y `SOCIAL_MEDIA_PLATFORMS` (`Object.freeze`).
  - Prepara la tipificación para despachos automatizados desde Payload CMS hacia canales sociales
    externos.
- **Lo que NO hace:**
  - No implementa aún llamadas HTTP directas a Meta Graph API (subcarpetas `facebook/`, `instagram/`
    y `threads/` reservadas en disco para evolución post-deploy).
  - No cuenta todavía con tabla SQL en `database/` (`social_media_campaigns` proyectada para
    `04_*.sql`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento entre Adaptadores:** Los futuros adaptadores por plataforma residirán aislados sin
   importaciones cruzadas entre ellos.
2. **Inmutabilidad y Contratos Estrictos:** Todo contrato termina en `.readonly()` y valida URLs con
   protocolo estricto `https://` o rutas internas `^\/(?!\/)[^\s]*$`.
3. **Source-First Puro (`OEDP-V18.1`):** `tsconfig.json` y `tsconfig.lib.json` fijan `strict: true`,
   `verbatimModuleSyntax: true`, `composite: false`, `noEmit: true`, cero `"references"`, cero
   `"outDir"` residual y barril nominal en `src/index.ts` sin `export *`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`8` archivos)

```text
libs/modules/social-media/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                       # Master Barrel nominal (MODULE_SOCIAL_MEDIA_VERSION = '1.1.0')
    └── lib/
        ├── schemas/SocialMediaContracts.schema.ts     # SocialMediaPlatformSchema, SocialMediaPostSchema, ISocialMediaProvider
        ├── social-media-kernel.ts                     # SOCIAL_MEDIA_PLATFORMS congelado
        ├── facebook/                                  # [VACÍA — reservada post-deploy]
        ├── instagram/                                 # [VACÍA — reservada post-deploy]
        └── threads/                                   # [VACÍA — reservada post-deploy]
```

### 4.2. Ficha Funcional

- **`SocialMediaContracts.schema.ts` (`58` líneas):** Define `SocialMediaPlatformSchema`
  (`FACEBOOK`, `INSTAGRAM`, `THREADS`), `SocialMediaPublicationStatusSchema` (`DRAFT`, `SCHEDULED`,
  `PUBLISHED`, `FAILED`, `CANCELLED`), `SocialMediaPostSchema` e interface `ISocialMediaProvider`.
- **`social-media-kernel.ts` (`26` líneas):** Expone `SOCIAL_MEDIA_PLATFORMS` sellado con
  `Object.freeze(...)`.
- **`src/index.ts` (`35` líneas):** Barril nominal `v1.1.0` exportando contratos y constantes.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.8 (`@floripa-dignidade/social-media`) completada:**
  - Contratos Zod (`SocialMediaPostSchema`, `SocialMediaPlatformSchema`,
    `SocialMediaPublicationStatusSchema`) y puerto `ISocialMediaProvider`.
  - Alineación completa _Source-First_ en `tsconfig.json` / `tsconfig.lib.json` (eliminados `outDir`
    y `tsBuildInfoFile`), `zod` declarado en `package.json` (`v1.1.0`), barril nominal en
    `src/index.ts` y `README.md` bajo `OEDP-V18.1`.
- **`[PROYECTADO]`** Adaptadores físicos bajo `facebook/`, `instagram/`, `threads/`, tabla
  `social_media_campaigns` (`database/04_*.sql`) y pruebas espejo en `tests/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (`package.json`):** `zod` (`^3.25.76`), `@swc/helpers` (`~0.5.18`).
- **Consumido por:** Reservado para la futura integración editorial CMS -> redes sociales.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.8

- **Ausencia de contratos Zod, envoltura Markdown colapsada y configuración de compilación:**
  Resueltos al `100%`.

### Mejoras Pendientes (Evolutivo Post-Deploy)

1. **Implementación de adaptadores y tabla SQL (`database/04_*.sql`):** Implementar llamadas a Meta
   Graph API al desplegar el pipeline editorial del CMS (`ADR 0034`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\social-media
```
