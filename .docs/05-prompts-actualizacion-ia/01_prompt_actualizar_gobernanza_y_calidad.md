# 01. PROMPT GRANULAR: ACTUALIZACIÓN DE GOBERNANZA, CALIDAD DE ENTREGAS, NOMENCLATURA ISO Y CONTRATOS ZOD

**Identificador:** FD-PROMPT-GRANULAR-01  
**Protocolo:** OEDP-V18.1  
**Prompt Maestro Padre:**
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`

---

## 1. OBJETIVO Y ALCANCE DOCUMENTAL

Ejecutar la auditoría, actualización y consolidación **uno a uno** de los cuatro artefactos
normativos residentes en `.docs/00-gobernanza-y-calidad/`, garantizando paridad exacta con las
reglas activas de calidad, control de versiones, seguridad de commits, nomenclatura ISO/IEC 11179 y
contratos Zod de `@floripa-dignidade/contracts`:

1. `.docs/00-gobernanza-y-calidad/00_directiva_maestra_gobernanza_documental.md` _(Actualizar)_
2. `.docs/00-gobernanza-y-calidad/01_manual_co_creacion_y_prompt_operativo_ia.md` _(Actualizar)_
3. `.docs/00-gobernanza-y-calidad/02_estandar_calidad_entregas_y_auditoria_git.md` _(Crear desde 0)_
   - **Absorbe de cuarentena:** `ai-interaction-protocol.md`, `trace-refactoring-manifesto.md`,
     `git-hooks-quality-shield.md` y reemplaza `_NOTAS.MD` por `pnpm purge:emissions`.
4. `.docs/00-gobernanza-y-calidad/03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md`
   _(Crear desde 0)_
   - **Absorbe de cuarentena:** `engineering-nomenclature-manual.md`, `standard-naming-iso.md`,
     `convenciones-codigo-proyecto.md`, `functional-atomicity.md`, `zod-soberano.md`.

---

## 2. PRECONDICIÓN DE EVIDENCIA (SNAPSHOT GRANULAR OBLIGATORIO)

Antes de redactar cualquiera de los 4 archivos anteriores, verifica que dispongas en tu sesión
activa del snapshot granular actualizado (`_granular-snapshoots/targets-list.txt`) con estas rutas
exactas de código y sus archivos documentales fuente:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\eslint.config.mjs
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\commitlint.config.mjs
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.lintstagedrc.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\package.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.husky
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.github
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts
```

_(Si el documento a confeccionar absorbe archivos en `.docs/99-archivo-legado-para-purga/`, solicita
adicionalmente las rutas exactas de los archivos fuente de `.docs/00-gobernanza-y-calidad/` y
`.docs/99-archivo-legado-para-purga/` que aún no estén en tu contexto)._

---

## 3. LÍNEA BASE DE VERDAD Y BRECHAS VERIFICADAS EN CÓDIGO (OBLIGATORIO DOCUMENTAR)

Al redactar cada documento de `.docs/00-gobernanza-y-calidad/`, contrasta el estándar teórico contra
estos hechos reales observados en el monorepo:

1. **ESLint (`eslint.config.mjs`):**
   - `[IMPLEMENTADO]` `complexity: ['error', 10]`, `eqeqeq: ['error', 'always']`, `no-console` (solo
     `warn`/`error`), `@typescript-eslint/no-explicit-any`, `no-floating-promises`,
     `await-thenable`, `sort-imports`, `naming-convention` (`I*` para interfaces y verbo +
     `*Boolean` para booleanos), restricción de `process.env` con 6 rutas exentas (`apps/**/*`,
     `environment-validator`, `scripts`, `tools`, `adversarial-simulation-engine`,
     `financial-ingestion-engine`).
   - `[IMPLEMENTADO]` Fronteras Nx: `scope:contracts` y `type:schema` como nodos hoja (`[]`),
     `type:data` bloqueado de `type:ui`.
   - `[BRECHA_DETECTADA]` `max-lines` está fijado en `1000` en `eslint.config.mjs`, mientras el
     estándar de atomización exige objetivo `<= 150` líneas (máximo operativo `<= 300`).

2. **Calidad Git y CI/CD (`.husky/`, `.lintstagedrc.json`, `commitlint.config.mjs`,
   `.github/workflows/ci.yml`):**
   - `[IMPLEMENTADO]` `.github/workflows/ci.yml` ejecuta las 15 compuertas completas (`find` de cero
     emisiones en `libs/`, `pnpm audit:workspace`, `pnpm format:check`, `pnpm weaver:build`,
     `nx affected -t lint typecheck test`, build de producción de aplicaciones afectadas y sonda
     `pnpm audit:infrastructure` en `main`).
   - `[PARCIAL]` Los hooks locales `.husky/commit-msg`, `.husky/pre-commit` y `.husky/pre-push`
     actualmente **solo aplican bloqueo estricto cuando `CI=true` o `VERCEL` está definido**,
     omitiendo la validación en commits locales; además `commit-msg` y `pre-push` invocan
     `_/husky.sh` (deprecado para Husky v10) y existen scripts inactivos `.husky/*.md`.
   - `[BRECHA_DETECTADA]` `.lintstagedrc.json` ejecuta `node ./node_modules/...` en lugar de
     `pnpm exec`; `commitlint.config.mjs` tiene `scope-enum` en severidad `1` (warning) con `28`
     ámbitos oficiales; existe el archivo ajeno `.github/workflows/articulo-discursos-odio.md` en la
     carpeta de workflows.

3. **Contratos SSOT (`libs/contracts`) y Nomenclatura ISO/IEC 11179:**
   - `[IMPLEMENTADO]` Dominios activos en `libs/contracts/src/index.ts`: `financial`
     (`PublicExpenditure.schema.ts`), `identity` (`UserAccessRole.schema.ts`,
     `UserIdentity.schema.ts`, `IdentityProfile.schema.ts`, `IdentityDocument.schema.ts` con Módulo
     11 CPF/CNPJ, `ProfileSessionPolicy.schema.ts` con TTL diferenciados) e `internationalization`
     (`SUPPORTED_LOCALES_REGISTRY`, `SupportedLocaleSchema`).
   - `[BRECHA_DETECTADA]` `libs/contracts/package.json` omite `zod` en `dependencies`;
     `PublicExpenditure.schema.ts` mantiene `.brand<'SovereignTaxIdentifier'>()`; los JSON i18n de
     `identity` usan la clave `INFRASTRUCTURE_CORE_AUDITOR` mientras el rol oficial es
     `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`; existen carpetas vacías `lib/pmf/` y `lib/social/`; y
     `README.md`/`tsconfig.json` conservan terminología heredada.

---

## 4. INSTRUCCIONES DE EJECUCIÓN PARA LA IA CONSUMIDORA

1. **Procesamiento Serial:** Redacta y entrega **un solo archivo objetivo por turno** de
   `.docs/00-gobernanza-y-calidad/`.
2. **Estructura Obligatoria:** Aplica la plantilla de 6 secciones definida en
   `00_prompt_maestro_auditoria_documental.md`, diferenciando siempre `[IMPLEMENTADO]`, `[PARCIAL]`,
   `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Purga Léxica Estricta:** Elimina toda metáfora informal en la prosa normativa; cualquier
   referencia a deuda existente en código se encierra entre comillas invertidas y se etiqueta como
   `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
4. **Cierre de Cuarentena:** Al completar `02_` y `03_`, indica explícitamente qué archivos de
   `.docs/99-archivo-legado-para-purga/` quedan listos para eliminación en
   `04_checklist_nivelacion_documental_docs.md`.

---

## 5. PROTOCOLO DE VERIFICACIÓN TERMINAL (`pnpm`)

```bash
pnpm format:write
pnpm format:check
pnpm exec nx typecheck @floripa-dignidade/contracts
pnpm exec nx lint @floripa-dignidade/contracts
pnpm audit:workspace
```

---

## 6. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Saneamiento de `.github/workflows/` y `.husky/` (Corto Plazo):** Retirar
   `.github/workflows/articulo-discursos-odio.md` fuera del directorio de workflows, eliminar la
   carga deprecada `_/husky.sh` en `.husky/commit-msg` y `.husky/pre-push`, y consolidar las
   versiones `.md` inactivas de `.husky/` bajo un modo configurable (`STRICT_LOCAL_HOOKS=true`).
2. **Declaración Explícita de `zod` en `libs/contracts/package.json` (Corto Plazo):** Evitar
   dependencia implícita por _hoisting_ de raíz bajo `pnpm` estricto.
3. **Alineamiento de Rol en i18n de `libs/contracts` y Purga de `SovereignTaxIdentifier` (Mediano
   Plazo):** Sincronizar `INFRASTRUCTURE_CORE_AUDITOR` $\rightarrow$
   `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en `libs/contracts/src/lib/identity/i18n/` y migrar la
   marca nominal fiscal con validación transversal en el Observatorio.
4. **Reducción Progresiva de `max-lines` en `eslint.config.mjs` (Largo Plazo):** Bajar el umbral
   global desde `1000` hacia `300` líneas a medida que avancen las olas de atomización en `libs/` y
   `apps/`.

---
