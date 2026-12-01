# UPDATE 2026-11-27 22:53 — Ola 2.6 (`libs/core/routing`): Exportaciones Nominales en `src/index.ts`

- **Contexto:** Cuarto aparato serial de la Ola 2.6 (`@floripa-dignidade/routing`).
  `libs/core/routing/src/index.ts` empleaba `export *` sobre los `4` módulos de contratos y
  constantes, citaba `OEDP-V14.0` y omitía `CORE_ROUTING_VERSION`.
- **Cambios consolidados:**
  - Reemplazados todos los `export *` por exportaciones nominales explícitas de valores y tipos
    (`export type { ... }`) bajo `verbatimModuleSyntax: true`, preservando el `100%` de la
    superficie pública hacia `apps/floripa-dignidade`.
  - Expuesta `CORE_ROUTING_VERSION = '1.1.2'` sincronizada con `package.json` y nivelada la cabecera
    TSDoc a `OEDP-V18.1` e `ISO/IEC 11179`.
  - Actualizada `.docs-projects/libs/core/routing/CONTEXT-routing.md` (§1, §3, §4.1, §4.2.A, §5, §6
    y §7).
- **Siguiente paso:** Ejecutar el Aparato 5 (`RoutingSensorRegistry.ts` y constantes/átomos: purga
  de `SWARM_SENSORS_PIPELINE`, aliases `@deprecated` y casteos `as`) tras verificar el snapshot
  correspondiente.
