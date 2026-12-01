#### Archivo 9: `.docs-projects/libs/modules/social-media/CONTEXT-social-media.md`

````markdown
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
  futura difusión editorial en Facebook, Instagram y Threads (**Stub Contractual Documentado**).
- **Lo que SÍ hace:**
  - Define y exporta `SocialMediaPlatformSchema`, `SocialMediaPublicationStatusSchema`,
    `SocialMediaPostSchema` (`.readonly()`, validación HTTPS y rutas internas seguras),
    `ISocialMediaProvider` y `SOCIAL_MEDIA_PLATFORMS` (`Object.freeze`).
- **Lo que NO hace:**
  - No implementa aún adaptadores HTTP bajo `facebook/`, `instagram/` ni `threads/` (diferidos a
    evolución post-deploy).
  - No cuenta todavía con tabla SQL (`social_media_campaigns` proyectada en `database/04_*.sql`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento entre Adaptadores:** Los futuros adaptadores por plataforma no se importan entre
   sí.
2. **Source-First Puro (`OEDP-V18.1`):** `tsconfig.json` y `tsconfig.lib.json` fijan `strict: true`,
   `verbatimModuleSyntax: true`, `composite: false`, `noEmit: true`, `references: []`, cero `outDir`
   residual y barril nominal sin `export *`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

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


5. Estado de Avance Real
[IMPLEMENTADO] Ola 5.8 (@floripa-dignidade/social-media) completada:
Contratos Zod (SocialMediaPostSchema, SocialMediaPlatformSchema,
SocialMediaPublicationStatusSchema) y puerto ISocialMediaProvider.
Alineación completa Source-First en tsconfig.json / tsconfig.lib.json (eliminados
outDir y tsBuildInfoFile), zod en package.json (v1.1.0), barril nominal en
src/index.ts y README.md bajo OEDP-V18.1.
[PROYECTADO] Adaptadores facebook/, instagram/, threads/, i18n/, tabla
social_media_campaigns (database/04_*.sql) y pruebas espejo en tests/.
6. Dependencias y Flujo de Datos
Consume: zod (^3.25.76), @swc/helpers (~0.5.18).
Consumido por: Reservado para futura integración editorial CMS
→
→
 redes sociales.


```
````
