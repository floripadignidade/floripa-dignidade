# @floripa-dignidade/contracts

Biblioteca central de **Única Fuente de Verdad (SSOT)** estructural para el ecosistema Floripa
Dignidade, operando bajo la doctrina _Source-First_ y la norma ISO/IEC 11179.

## Responsabilidades

- Contratos de identidad civil, perfiles multidimensionales, validación fiscal (CPF/CNPJ Módulo 11)
  y políticas de sesión `HttpOnly`.
- Jerarquía oficial de roles de autoridad institucional (RBAC multi-tenant) alineada con las
  migraciones SQL de base de datos.
- Contrato maestro de partidas presupuestarias y gasto público municipal
  (`PublicExpenditureSchema`).
- Catálogo maestro de internacionalización BCP 47 (`SupportedLocales.schema.ts`).

## Reglas Arquitectónicas

- **Nodo Hoja Puro (`scope:contracts`, `type:schema`):** Cero dependencias de otros workspaces y
  cero llamadas I/O. Su única dependencia autorizada es `zod`.
- **Inmutabilidad y Tipado Nominal:** Todos los esquemas compuestos aplican `.readonly()`, los
  catálogos usan `Object.freeze(...)` con `as const`, y los identificadores críticos emplean
  `.brand<...>()`.
- **Exportaciones Nominales:** El barril `src/index.ts` expone todos los símbolos de forma explícita
  sin recurrir a `export *`.
