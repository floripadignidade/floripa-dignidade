# 00. DIRECTIVA MAESTRA DE GOBERNANZA DOCUMENTAL, MIGRACIÓN Y PRECEDENCIA ARQUITECTÓNICA

**Código:** ADR 0033 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** Todo el monorepo `floripa-dignidade` (`apps/`, `libs/`, `scripts/`,
`tests/`, `database/`, `.docs/`, `.docs-projects/`, `.github/`, `.husky/`)  
**Normas de Referencia:** ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Calidad de Software),
ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), ISO/IEC/IEEE 42010 (Descripción Arquitectónica), RFC
6265bis (Cookies `__Host-`), W3C WCAG 2.2 AAA, Conventional Commits v1.0.0.  
**Última Evidencia Auditada:** `2026-11-21` (regla `updates/` nivelada el `2026-11-24`)
(`eslint.config.mjs`, `commitlint.config.mjs`, `.lintstagedrc.json`, `package.json`,
`tsconfig.base.json`, `.husky/`, `.github/`, `libs/contracts/`, `.docs/`, `.docs-projects/`)

---

## 1. Propósito Arquitectónico y Alcance

El ecosistema **Floripa Dignidade** opera como plataforma cívica de misión crítica para la defensa
de los Derechos Humanos y la fiscalización del gasto público. Un sistema con esta responsabilidad
social no tolera ambigüedades normativas, documentación desincronizada ni directivas contradictorias
entre generaciones históricas de arquitectura.

Esta directiva constituye la **Constitución Documental de Precedencia** del monorepo: establece la
jerarquía oficial de verdad técnica, el protocolo serial de migración y purga de manifiestos
legados, las reglas obligatorias de cuándo y cómo documentar, y la matriz de decisiones tecnológicas
vigentes contrastada contra la configuración real del repositorio.

_(Nota operativa: El manual y prompt operativo de co-creación para sesiones de Inteligencia
Artificial reside de forma separada en
`.docs/00-gobernanza-y-calidad/01_manual_co_creacion_y_prompt_operativo_ia.md` y en el orquestador
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`)._

---

## 2. Mapa Real de Implementación (Estado Verificado)

- `[IMPLEMENTADO]` **Taxonomía Canónica en `.docs/`:** Estructura modular vigente distribuida en
  `.docs/00-gobernanza-y-calidad/`, `.docs/01-arquitectura-tecnica/` (`nucleo-monorepo/`,
  `infraestructura-y-observabilidad/`, `seguridad-y-acceso/`, `frontend-e-internacionalizacion/`),
  `.docs/02-especificaciones-de-dominio/`, `.docs/03-estrategia-y-planificacion/` (`institucional/`,
  `backlogs-y-evolucion/`), `.docs/04-registro-historico/`, `.docs/05-prompts-actualizacion-ia/` y
  `.docs/99-archivo-legado-para-purga/`.
- `[IMPLEMENTADO]` **Orquestación de Prompts Granulares y Tablero de Control:** Completados `00_` a
  `07_` en `.docs/05-prompts-actualizacion-ia/` y tablero activo en `.docs/TODO-DOCS.md`.
- `[IMPLEMENTADO]` **Capa de Memoria Conceptual (`.docs-projects/`):** `70` archivos cubriendo
  `34/34` bloques del ecosistema (`CONTEXT-*.md` + `updates/`) y `INDEX-ECOSYSTEM.md`.
- `[IMPLEMENTADO]` **Bitácora Verbosa de Hidratación:** `.docs/journal/session-ledger.jsonl` y
  `.docs/BITACORA_HIDRATACION.md` saneados y sincronizados 1:1.
- `[IMPLEMENTADO]` **Compuertas Mecánicas en CI y Raíz:** `eslint.config.mjs` (Flat Config con
  Project Service y `@nx/enforce-module-boundaries`), `commitlint.config.mjs` (`11` tipos y `28`
  ámbitos), `.lintstagedrc.json`, `tsconfig.base.json` (_Source-First_ puro) y
  `.github/workflows/ci.yml` (`15` pasos de validación).
- `[PARCIAL]` **Nivelación de Estándares Canónicos (`.docs/` Fases 2–7):** En ejecución serial;
  permanecen documentos pendientes de creación/actualización en `00-` a `04-`, reconciliación en
  `.docs-projects/` y purga controlada de `.docs/99-archivo-legado-para-purga/` y `_docs/`.
- `[PARCIAL]` **Hooks Locales `.husky/`:** Configurados para bloqueo estricto únicamente cuando
  `CI=true` o `VERCEL` está definido; omiten bloqueo en commits/pushes locales de desarrollo.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Pirámide de Precedencia y Verdad Técnica

Cuando un ingeniero humano o un agente de Inteligencia Artificial consulte documentación o código
del repositorio, aplicará estrictamente esta jerarquía descendente:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ 1. ESTÁNDARES CANÓNICOS VIGENTES (.docs/00- a 03-*)                          │ ◄── LEY NORMATIVA
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 2. REGISTRO HISTÓRICO E HIDRATACIÓN (.docs/04-*, BITACORA_HIDRATACION.md)   │ ◄── HECHOS CONSOLIDADOS
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 3. CONTRATOS SSOT Y ESQUEMAS ZOD (libs/contracts/ + database/*.sql)          │ ◄── CONTRATO EN RUNTIME
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 4. CONFIGURACIONES DE COMPILACIÓN Y CI (eslint, tsconfig.base, nx, ci.yml)   │ ◄── FRONTERAS MECÁNICAS
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 5. MAPA CONCEPTUAL (.docs-projects/) [SUBORDINADO A EVIDENCIA EN CÓDIGO]     │ ◄── MEMORIA OPERATIVA
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 6. CUARENTENA Y LEGADO (.docs/99-archivo-legado-para-purga/ y _docs/)        │ ◄── SIN VALOR VIGENTE
└──────────────────────────────────────────────────────────────────────────────┘
```

**Regla de Oro de Precedencia:** Todo archivo ubicado en `.docs/99-archivo-legado-para-purga/` o en
la carpeta previa `_docs/` carece de autoridad normativa. Ante cualquier contradicción frente al
código verificado o a los estándares de `.docs/00-` a `03-`, prevalecen los estándares vigentes
respaldados por evidencia física del código fuente.

### 3.2. Protocolo Serial de Consolidación y Purga Documental

1. **Procesamiento Serial (1 archivo = 1 turno):** Queda prohibido generar o reescribir múltiples
   documentos en una misma entrega. Cada documento emitido debe entregarse 100% completo (prohibido
   usar elisiones tipo `// ... resto del contenido ...`).
2. **Precondición de Evidencia Física:** Ningún documento puede redactarse asumiendo
   implementaciones no verificadas en el snapshot granular vigente. Cada especificación debe
   etiquetar explícitamente `[IMPLEMENTADO]`, `[PARCIAL]`, `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Requisitos para Eliminar un Manifiesto en Cuarentena:** Un archivo de
   `.docs/99-archivo-legado-para-purga/` solo puede marcarse para eliminación en
   `.docs/TODO-DOCS.md` cuando:
   - Su contenido vigente haya sido absorbido e integrado en su documento receptor oficial (o su
     desautorización expresa haya quedado asentada si contradecía _Source-First_ / _OEDP-V18.1_).
   - Sus metáforas informales (`Zenith`, `Sovereign`, `Bunker`, `Aduana`, `Lego`, `Neural Sentinel`,
     `Blood Flow`, `Swarm`, `God Tier`, `Handshake`) hayan sido purgadas de la prosa normativa.
   - Se haya verificado que ningún script o enlace activo del monorepo dependa de su ruta física.

### 3.3. Tabla Maestra de Mapeo, Absorción y Purga (`.docs/99-archivo-legado-para-purga/` y `_docs/`)

| Origen en Cuarentena / Legado                                                                                                                                        | Destino Canónico Receptor (`.docs/`)                                                                                     | Acción de Transición                                                           |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| `notas-obsoletas/_NOTAS.MD`                                                                                                                                          | `.docs/00-gobernanza-y-calidad/02_estandar_calidad_entregas_y_auditoria_git.md`                                          | Absorción de comando `pnpm purge:emissions` y purga                            |
| `ai-interaction-protocol.md`, `trace-refactoring-manifesto.md`, `git-hooks-quality-shield.md`                                                                        | `.docs/00-gobernanza-y-calidad/02_estandar_calidad_entregas_y_auditoria_git.md`                                          | Absorción y purga                                                              |
| `engineering-nomenclature-manual.md`, `standard-naming-iso.md`, `convenciones-codigo-proyecto.md`, `functional-atomicity.md`, `zod-soberano.md`                      | `.docs/00-gobernanza-y-calidad/03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md`                               | Absorción y purga                                                              |
| `_manifiesto-de-resolucion-y-simplificacion.md`, `modern-typescript-resolution-standard.md`, `module-boundaries.md`                                                  | `.docs/01-arquitectura-tecnica/nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md`                    | Absorción (alineada a `eslint.config.mjs`) y purga                             |
| `zenith-architecture-standard.md`, `architecture.md`                                                                                                                 | `.docs/01-arquitectura-tecnica/nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md`                    | Desautorización explícita y purga directa sin absorción                        |
| `telemetry-observability.md`, `cloud-sovereign-infrastructure.md`                                                                                                    | `.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/01_observabilidad_telemetria_e_infraestructura_cloud.md` | Absorción (alineada a `TelemetrySignalSchema`) y purga                         |
| `neural-sentinel.md`                                                                                                                                                 | `.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/01_observabilidad_telemetria_e_infraestructura_cloud.md` | Desautorización explícita (`apps/neural-sentinel` inexistente) y purga directa |
| `manifiesto-de-persistencia.md`, `manifiesto-implementacion-gradual-tanstack.md`                                                                                     | `.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/02_persistencia_cliente_y_sincronizacion_tanstack.md`    | Absorción y purga                                                              |
| `internationalization-i18n.md`, `internationalization-weaver-engine.md`                                                                                              | `.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/01_internacionalizacion_universal_y_compilador_weaver.md` | Absorción y purga                                                              |
| `branding-and-visual-identity-manifesto.md`, `graphic-assets-and-public-vault.md`, `mobile-first-responsive.md`, `frontend-portal-strategy.md`, `seo-performance.md` | `.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/02_identidad_visual_activos_publicos_responsivo_y_seo.md` | Absorción y purga                                                              |
| Carpeta raíz heredada `_docs/` (`43` archivos)                                                                                                                       | `.docs/` + `.docs/TODO-DOCS.md`                                                                                          | Retiro integral tras cerrar Fases `2` a `5`                                    |

### 3.4. Cuándo y Cómo Documentar

1. **Eventos que obligan actualización documental:**
   - Alta, retiro o reetiquetado de cualquier workspace Nx (`project.json`), dependencia transversal
     o alias en `tsconfig.base.json`.
   - Creación o modificación de migraciones SQL en `database/` o esquemas SSOT en `libs/contracts/`.
   - Cambios en estrategia de sesiones, cookies, ruteo perimetral o variables de entorno.
   - Resolución de fallos en CI/CD (GitHub Actions, Vercel, Husky) o refactorizaciones
     estructurales: asentar en `.docs/04-registro-historico/BITACORA.md` y
     `.docs/BITACORA_HIDRATACION.md` (`pnpm journal:log`), además de actualizar la ficha
     correspondiente en `.docs-projects/`.
2. **Plantilla Canónica Obligatoria (6 Secciones):** Todo documento en `.docs/00-` a `.docs/03-` se
   estructura bajo: (1) Propósito Arquitectónico y Alcance, (2) Mapa Real de Implementación
   (`IMPLEMENTADO`/`PARCIAL`/`PROYECTADO`), (3) Reglas de Inviolabilidad, Contratos y Límites
   Modulares, (4) Brechas Detectadas entre Código y Estándar, (5) Protocolo de Verificación Terminal
   (`pnpm`), y (6) Mejoras Futuras e Implementación Gradual.
3. **Nomenclatura Obligatoria de Notas Incrementales en `.docs-projects/` (`updates/`):** Toda nueva
   nota incremental emitida en `.docs-projects/<ruta-del-bloque>/updates/` debe anteponer fecha y
   hora local (`America/Sao_Paulo`) en formato **`YYYY-MM-DD_HH-mm_<tema>.md`** (usando `-` como
   separador horario sin `:` por compatibilidad Windows y ordenación cronológica exacta). Las notas
   históricas previas (`2026-11-20_*`, `2026-11-22_*`, `2026-11-24_*`) se conservan sin renombrar.

### 3.5. Matriz de Priorización Tecnológica (Verdad Vigente)

| Dimensión                | Configuración Rechazada                                                                             | Estándar Obligatorio Vigente                                                                                              | Justificación Técnica                                                                           |
| :----------------------- | :-------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------- |
| Compilación TypeScript   | Proyectos compuestos (`composite: true`, `declaration: true`, punteros `.d.ts` en `dist/out-tsc/`). | _Source-First_ puro: `composite: false`, `noEmit: true`, `declaration: false`, `references: []`.                          | Elimina colisiones `TS6305`/`TS6306`/`TS6310` y habilita resolución directa en Next.js 16 y Nx. |
| Resolución de Rutas      | Propiedad `"baseUrl": "."` o importaciones con extensión sintética `.js` en `.ts`.                  | Cero `baseUrl`; `paths` desde `./libs/.../src/index.ts`; imports relativos sin extensión (`moduleResolution: "bundler"`). | Evita resoluciones no deterministas y errores/advertencias de Turbopack en producción.          |
| Gestión de Sesiones      | Compartir token entre CMS y Portal o guardar JWT en `localStorage`.                                 | Cookies `HttpOnly` aisladas por dominio (`__Host-fd_cms-token` en CMS; `__Host-fd_portal_session` en `identity`).         | Cumple RFC 6265bis, OWASP ASVS e impide _Cookie Tossing_ y robo de tokens vía XSS.              |
| Observabilidad           | `console.log` o estructuras libres de log.                                                          | `EmitTelemetrySignal` validado por `TelemetrySignalSchema` (`occurrenceTimestampISO`, `CorrelationIdentifier`, tags SRE). | Trazabilidad distribuida auditable en `system_telemetry_logs` y privacidad LGPD.                |
| Internacionalización     | Archivo monolítico manual o silos planos legados.                                                   | Silos modulares `i18n/<bcp47>/<namespace>.json` validados con Zod y compilados por `pnpm weaver:build`.                   | Descentraliza propiedad lingüística (ADR 0030) y evita colisiones de fusión en Git.             |
| Nomenclatura             | Abreviaturas (`req`, `res`, `err`, `btn`) y metáforas (`Zenith`, `Sovereign`, `Aduana`).            | Prosa ISO/IEC 11179 (`[Objeto][Propiedad][Representación]`, interfaces `I*`, booleanos `*Boolean`).                       | Precisión semántica para auditoría humana y automatizada.                                       |
| Gestor de Paquetes y Git | `npm`, `yarn`, `npx`, o evasión de hooks (`--no-verify`).                                           | Exclusivo `pnpm` / `pnpm exec` (`pnpm@10.26.1`); Conventional Commits según `commitlint.config.mjs`.                      | Determinismo del lockfile y cumplimiento de compuertas CI.                                      |

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Hooks Locales `.husky/` y `.lintstagedrc.json`:**
   - `.husky/commit-msg`, `.husky/pre-commit` y `.husky/pre-push` solo ejecutan validaciones cuando
     `CI=true` o `VERCEL` está definido (en local omiten el bloqueo), cargan `_/husky.sh` (deprecado
     para Husky v10) y conviven con archivos inactivos `commit-msg.md`, `pre-commit.md` y
     `pre-push.md`.
   - `.lintstagedrc.json` invoca `node ./node_modules/...` en lugar de `pnpm exec`.
2. **`[BRECHA_DETECTADA]` Higiene en `.github/workflows/` y `eslint.config.mjs`:**
   - En `.github/workflows/` reside el artículo ajeno `articulo-discursos-odio.md` (`401` líneas);
     `ci.yml` conserva la etiqueta `(32/32)` en el paso 7 (el reporte actual audita `33/33`) e
     inyecta `SOVEREIGN_EMERGENCY_TOKEN` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
   - `eslint.config.mjs` mantiene `max-lines` en `1000` (muy por encima del objetivo SRP `<= 150` /
     `<= 300`).
3. **`[BRECHA_DETECTADA]` Higiene en `libs/contracts/`:**
   - `libs/contracts/package.json` omite `zod` en `dependencies` (depende por _hoisting_ raíz).
   - `PublicExpenditure.schema.ts` conserva `.brand<'SovereignTaxIdentifier'>()`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]` y redefine su propio `TerritorialTechnicalIdentifierSchema`;
     `IdentityAuthorityAudit.schema.ts` usa `.brand<'UserIdentifier'>()`.
   - `identity/i18n/` utiliza la clave `INFRASTRUCTURE_CORE_AUDITOR` mientras el rol oficial es
     `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`; `IdentityAccessRole.schema.ts` duplica
     `UserAccessRole.schema.ts`; existen carpetas vacías `lib/pmf/` y `lib/social/`; y `README.md`
     conserva terminología `Zenith` / `Búnker`.
4. **`[BRECHA_DETECTADA]` Duplicidad Física `_docs/` vs. `.docs/`:**
   - El directorio heredado `_docs/` (`43` archivos) permanece en la raíz del repositorio junto a
     `.docs/` y a `.docs/99-archivo-legado-para-purga/`, generando riesgo de lectura desactualizada
     por herramientas externas.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm format:write
pnpm format:check
pnpm audit:workspace
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts --parallel=1
pnpm exec commitlint --from=HEAD~1 --to=HEAD
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Consolidación de Ruta del Tablero de Nivelación (Corto Plazo):** Definir tras cerrar Fases 2–5
   la ubicación única definitiva entre `.docs/TODO-DOCS.md` y
   `.docs/03-estrategia-y-planificacion/backlogs-y-evolucion/04_checklist_nivelacion_documental_docs.md`,
   evitando referencias cruzadas rotas.
2. **Saneamiento de `.github/workflows/`, `.husky/` y `.lintstagedrc.json` (Corto Plazo):** Retirar
   `articulo-discursos-odio.md` fuera de `.github/workflows/`, eliminar la carga de `_/husky.sh`,
   consolidar los scripts `.md` de `.husky/` bajo un flag explícito (`STRICT_LOCAL_HOOKS`) y migrar
   `.lintstagedrc.json` a `pnpm exec`.
3. **Alineamiento de `libs/contracts` (Mediano Plazo):** Declarar `zod` explícitamente en
   `libs/contracts/package.json`, unificar `IdentityAccessRole.schema.ts` como puente hacia
   `UserAccessRole.schema.ts`, alinear `INFRASTRUCTURE_CORE_AUDITOR` $\rightarrow$
   `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en `identity/i18n/` y retirar `SovereignTaxIdentifier` /
   `UserIdentifier` con validación de consumidores.
4. **Endurecimiento Progresivo de `max-lines` y Purga de `_docs/` (Mediano Plazo):** Reducir
   gradualmente `max-lines` en `eslint.config.mjs` desde `1000` hacia `300` líneas y ejecutar el
   retiro verificado de `_docs/` y `.docs/99-archivo-legado-para-purga/` al completar la Fase 7.

---
