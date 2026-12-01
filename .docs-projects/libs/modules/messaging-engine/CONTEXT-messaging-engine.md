# CONTEXT-messaging-engine — Módulo de Mensajería, Alertas, Presencia y Grupos (`libs/modules/messaging-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/messaging-engine`
- **Archivo conceptual:** `.docs-projects/libs/modules/messaging-engine/CONTEXT-messaging-engine.md`
- **Paquete:** `@floripa-dignidade/messaging-engine` (`v1.8.0` sincronizada en `package.json` y
  `MODULE_MESSAGING_ENGINE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Peer Dependencies:** `react` (`^19.0.0`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/messaging-engine`
    (`tsc -p libs/modules/messaging-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/messaging-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/messaging-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/modules/messaging-engine`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-03, FD-EST-DB-02, ADR
  0015, ADR 0030, ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Orquestar la comunicación institucional y comunitaria en 5 subdominios
  sobre Supabase PostgREST (`database/02_ecosystem_operational_ledgers.sql`): Alertas de sistema,
  Web Push PWA, Mensajería directa P2P, Buzón unificado cronológico y Presencia en tiempo real /
  Gobernanza comunitaria.
- **Lo que SÍ hace:**
  - Valida con Zod `.readonly()` las 6 entidades de dominio (`SystemNotification`, `DirectMessage`,
    `CommunicationGroup`, `CommunicationGroupMembership`, `UserPresence`, `PushPayload`).
  - Despacha alertas institucionales y mensajes directos con protección anti-IDOR, timeouts
    cancelables y trazabilidad distribuida `X-Floripa-Correlation-ID`.
  - Consulta y consolida el buzón unificado en orden LIFO con manejo de excepciones de reporte
    único.
  - Sincroniza la presencia ciudadana mediante firmas deterministas
    (`CalculatePresenceStateSignature`) y suscripciones reactivas desacopladas
    (`usePresenceTransmissionConnector`).
- **Lo que NO hace:**
  - No envía correos electrónicos (delegado a `newsletter` / `resend-provider`) ni WhatsApp
    (delegado a `whatsapp/communication-service`).
  - No ejecuta mutaciones directas de base de datos sin pasar por los contratos de autorización y
    enmascaramiento LGPD.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Soft Delete Inviolable:** Alertas y mensajes transicionan a `ARCHIVED_*` o `TRASHED_DELETED`,
   excluidos de consultas ordinarias.
2. **Protección Anti-IDOR:** Las mutaciones validan la propiedad del actor sobre el identificador
   destino en PostgREST.
3. **Resiliencia de Red y Timeouts:** Todas las solicitudes fetch incorporan
   `AbortSignal.timeout(...)` (5s a 10s).
4. **Idempotencia de Presencia:** La huella calculada por `CalculatePresenceStateSignature` evita
   escrituras redundantes.
5. **Source-First Puro:** Exportaciones nominales explícitas en `src/index.ts`, cero `export *`,
   `noEmit: true` y paridad con `database/02_`.

---

## 4. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.3 completada:**
  - Consultas y agregadores endurecidos con timeouts SRE, `ValidateEnvironmentContract` y reporte
    forense único.
  - Hook `usePresenceTransmissionConnector` nivelado con `IGlobalInfrastructureStore` y
    `CalculatePresenceStateSignature`.
  - Barril `src/index.ts` nivelado a `v1.8.0` con exportaciones nominales explícitas.
  - `package.json` sincronizado a `1.8.0`, sin dependencia espuria de
    `@floripa-dignidade/shared-ui-foundry` y con `react` en `peerDependencies`.
  - `README.md` reescrito bajo `OEDP-V18.1` con diagrama de flujo Mermaid.
- **`[PROYECTADO]`** Suite de pruebas espejo en `tests/src/lib/modules/messaging-engine/` y Edge
  Function `deliver-push-signal`.

---

## 5. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\messaging-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
```
