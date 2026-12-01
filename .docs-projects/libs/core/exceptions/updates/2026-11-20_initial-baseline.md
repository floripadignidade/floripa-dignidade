# Fragmento de Contexto: Línea Base `libs/core/exceptions`

- **Fecha:** 2026-11-20
- **Estado:** 15 archivos documentados; base isomórfica sin dependencias internas.
- **Hallazgos clave:**
  - `ErrorCodeSchema` tiene 10 códigos, `i18n` cubre 5, y existen 2 subclases (`400` y `500`).
  - `MapHttpErrorToException` preserva status/categoría real dentro de `runtimeContextSnapshot`,
    aunque retorna instancias `400`/`500`.
  - `README.md` y versión en `package.json` (`1.2.1` vs `1.3.2`) desfasados respecto al código
    actual.
- **Siguiente paso sugerido:** Revisar `GlobalBaseException.spec.ts` al llegar a `tests/`.
