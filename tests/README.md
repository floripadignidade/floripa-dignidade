# 🧪 QA Mirror Suite (`@floripa-dignidade/qa-mirror`)

**Estatus:** Reference Architecture (OEDP-V18.1)  
**Rol:** Suite centralizada de pruebas unitarias y de integración (_Mirror Testing_) aislada de
`libs/` y `apps/` para preservar paquetes de despliegue limpios.  
**Tags:** `scope:qa`, `type:tool`, `platform:isomorphic`

---

## 1. Misión Arquitectónica

El workspace `@floripa-dignidade/qa-mirror` concentra las especificaciones `.spec.ts` / `.spec.tsx`
del monorepo ejecutadas mediante **Jest 30** y **`@swc/jest`** bajo resolución _Source-First_
derivada dinámicamente desde `tsconfig.base.json`.

### Principios Operativos

1. **Zero Contamination:** Ningún archivo `*.spec.ts` o `*.test.ts` reside dentro de `libs/`; las
   pruebas replican la topología de `libs/` y `apps/` bajo `tests/src/lib/` y `tests/src/apps/`.
2. **Aislamiento Cloud-Primary:** Las pruebas no realizan llamadas reales a Supabase, Resend, Meta
   WhatsApp ni proveedores de IA; utilizan stubs deterministas y mocks explícitos de
   `@floripa-dignidade/environment-validator`.
3. **Verificación de Tipos de Especificaciones:** `tests/tsconfig.spec.json` valida los archivos de
   prueba con `--noEmit` sin emisión de artefactos intermedios.

---

## 2. Verificación Terminal (`pnpm`)

```bash
pnpm test:unit
pnpm exec nx test @floripa-dignidade/qa-mirror --codeCoverage
pnpm exec nx typecheck @floripa-dignidade/qa-mirror
pnpm exec nx lint @floripa-dignidade/qa-mirror
```
