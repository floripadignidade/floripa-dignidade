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
  - `pnpm exec nx build @floripa-dignidade/messaging-engine` (`@nx/js:swc` ->
    `dist/libs/modules/messaging-engine`)
  - `pnpm test:unit` (suite espejo en
    `tests/src/lib/modules/messaging-engine/MessagingEngineModule.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-03, FD-EST-DB-02, ADR
  0015, ADR 0030, ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Orquestar la comunicación institucional y comunitaria en `5`
  subdominios sobre Supabase PostgREST (`database/02_ecosystem_operational_ledgers.sql`): alertas de
  sistema, notificaciones Web Push PWA, mensajería directa entre pares, buzón unificado cronológico
  y presencia en tiempo real / gobernanza comunitaria.
- **Lo que SÍ hace:**
  - Valida con Zod `.readonly()` las `6` entidades de dominio (`SystemNotification`,
    `DirectMessage`, `CommunicationGroup`, `CommunicationGroupMembership`, `UserPresence`,
    `PushPayload`) y diccionarios trilingües (`MessagingEngineI18nSchema` +
    `pt-BR`/`es-ES`/`en-US`).
  - Despacha alertas institucionales y mensajes directos con protección anti-IDOR, timeouts
    cancelables (`AbortSignal.timeout`), cabeceras `X-Floripa-Correlation-ID` y reporte forense
    único sobre `GlobalBaseException`.
  - Consulta y consolida el buzón unificado en orden descendente (`order=dispatched_at.desc`),
    validando UUIDs contra inyección SQL y parseando `Content-Range` en conteos.
  - Sincroniza la presencia ciudadana mediante firmas deterministas
    (`CalculatePresenceStateSignature`) y el hook reactivo `usePresenceTransmissionConnector`
    desacoplado hacia `IGlobalInfrastructureStore` y `POST /api/presence/sync`.
  - Gestiona grupos comunitarios, membresías idempotentes y delegación de voto.
- **Lo que NO hace:**
  - No envía correos electrónicos (delegado a `@floripa-dignidade/newsletter` y
    `@floripa-dignidade/resend-provider`) ni mensajes de WhatsApp (delegado a
    `@floripa-dignidade/whatsapp-communication-service`).
  - No lee `SUPABASE_SERVICE_ROLE_KEY` dentro de componentes cliente ni ejecuta todavía la Edge
    Function `deliver-push-signal` en Supabase.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Borrado Lógico Inviolable:** Las alertas y los mensajes directos transicionan a `ARCHIVED_*` o
   `TRASHED_DELETED`, excluidos de las consultas ordinarias.
2. **Protección Anti-IDOR y Validación UUID:** Toda mutación y consulta valida identificadores
   ciudadanos mediante Zod antes de construir filtros PostgREST codificados.
3. **Resiliencia de Red y Timeouts:** Las operaciones HTTP aplican `AbortSignal.timeout(...)`,
   cabecera `X-Floripa-Correlation-ID` y `ValidateEnvironmentContract`.
4. **Idempotencia de Presencia:** `CalculatePresenceStateSignature` genera una firma determinista
   para evitar escrituras redundantes en `user_presence_ledger`.
5. **Source-First Puro y Barril Nominal:** `src/index.ts` realiza exportaciones nominales explícitas
   (cero `export *`, versión `1.8.0`), `package.json` declara `react` en `peerDependencies` sin
   dependencias sin uso (`@floripa-dignidade/shared-ui-foundry` retirada), y los ledgers coinciden
   `1:1` con `database/02_ecosystem_operational_ledgers.sql`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`57` archivos)

```text
libs/modules/messaging-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Barril maestro nominal (v1.8.0)
    └── lib/
        ├── i18n/
        │   ├── MessagingEngineI18n.schema.ts
        │   ├── ResolveMessagingDictionary.ts
        │   └── {en-US, es-ES, pt-BR}.json
        ├── schemas/
        │   ├── CommunicationGroup.schema.ts
        │   ├── CommunicationGroupMembership.schema.ts
        │   ├── DirectMessage.schema.ts
        │   ├── PushPayload.schema.ts
        │   ├── SystemNotification.schema.ts
        │   └── UserPresence.schema.ts
        └── logic/
            ├── atomic/
            │   ├── CalculatePresenceStateSignature.ts
            │   ├── IdentifyHardwarePlatform.ts
            │   ├── MessagingOrchestrationHelpers.ts
            │   ├── ValidateCommunicationGroupAdn.ts
            │   └── ValidateGroupCreationAuthority.ts
            ├── dispatchers/
            │   ├── atomic/PersistNotificationToCloud.ts
            │   ├── atoms/VerifyCitizenPushReachability.ts
            │   ├── CreatePrimaryDatabaseHeaders.ts
            │   ├── DispatchPushNotification.ts
            │   ├── DispatchSystemNotification.ts
            │   ├── PersistCommunicationGroup.ts
            │   ├── PersistDirectMessageTransaction.ts
            │   ├── PersistMembershipTransition.ts
            │   ├── SendDirectMessage.ts
            │   └── TransmitPushSignal.ts
            ├── hooks/
            │   └── usePresenceTransmissionConnector.ts
            ├── mappers/
            │   ├── ConsolidateUnifiedInboxEvents.ts
            │   ├── MapCommunicationGroupToPersistence.ts
            │   ├── MapDirectMessageToPersistence.ts
            │   ├── MapNotificationToLedgerRecord.ts
            │   ├── MapPresenceToLedgerSnapshot.ts
            │   └── MapToUnifiedCommunicationEvent.ts
            ├── mutators/
            │   ├── atomic/
            │   │   ├── schemas/ManageGroupMembership.schema.ts
            │   │   └── ExecutePresenceSyncTransaction.ts
            │   ├── ArchiveMessageThread.ts
            │   ├── CreateCommunicationGroup.ts
            │   ├── DelegateVotingAuthority.ts
            │   ├── ManageEnterpriseGroupMembership.ts
            │   ├── ManageGroupMembership.ts
            │   ├── MarkNotificationAsRead.ts
            │   ├── UpdateMessageThreadStatus.ts
            │   └── UpdateUserPresence.ts
            └── queries/
                ├── atoms/{AssembleInboxSnapshot, BuildInboxQueryFilters}.ts
                ├── FetchLedgerCount.ts
                ├── FetchMessagingLedgerData.ts
                ├── FetchSingleLedgerRecord.ts
                ├── GetCitizenPushToken.ts
                ├── GetUnifiedCitizenInbox.ts
                └── GetUnreadNotificationsCount.ts
```

### 4.2. Ficha Funcional Consolidada (`Ola 5.3`)

- **Contratos (`schemas/*` e `i18n/*`):** Valida las `6` estructuras de comunicación y resuelve
  mensajes localizados mediante `ResolveMessagingDictionary`.
- **Despachadores (`dispatchers/*`):** `CreatePrimaryDatabaseHeaders`, `DispatchSystemNotification`,
  `DispatchPushNotification`, `TransmitPushSignal`, `SendDirectMessage`,
  `PersistDirectMessageTransaction`, `PersistCommunicationGroup` y `PersistMembershipTransition`.
- **Mutadores (`mutators/*`):** `ArchiveMessageThread`, `UpdateMessageThreadStatus`,
  `MarkNotificationAsRead`, `CreateCommunicationGroup`, `ManageGroupMembership`,
  `ManageEnterpriseGroupMembership`, `DelegateVotingAuthority`, `UpdateUserPresence` y
  `ExecutePresenceSyncTransaction`.
- **Consultas, Mapeadores y Hook (`queries/*`, `mappers/*`, `hooks/*`):** `GetUnifiedCitizenInbox`,
  `GetUnreadNotificationsCount`, `GetCitizenPushToken`, `FetchMessagingLedgerData`,
  `FetchSingleLedgerRecord`, `FetchLedgerCount`, `ConsolidateUnifiedInboxEvents`,
  `MapToUnifiedCommunicationEvent` y `usePresenceTransmissionConnector`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.3 (`@floripa-dignidade/messaging-engine`) completada:**
  - Consultas, agregadores y mutadores endurecidos con timeouts SRE, `ValidateEnvironmentContract`,
    `X-Floripa-Correlation-ID` y reporte forense único.
  - Hook `usePresenceTransmissionConnector` nivelado con `IGlobalInfrastructureStore`,
    `CalculatePresenceStateSignature` y desconectado hacia `POST /api/presence/sync` (`Ola 6.1`).
  - Purgados los duplicados legados (`CalculatePresenceSovereignSignature.ts`,
    `DetermineDevicePlatform.ts`, `ManageSovereignMembership.ts`,
    `CreateSovereignDatabaseHeaders.ts`).
  - Barril nominal `v1.8.0` en `src/index.ts`, `package.json` alineado (`react` en
    `peerDependencies`), `README.md` bajo `OEDP-V18.1` y suite espejo en
    `tests/src/lib/modules/messaging-engine/MessagingEngineModule.spec.ts`.
- **`[PROYECTADO]`** Despliegue de la Edge Function `deliver-push-signal` en Supabase y verificación
  criptográfica dedicada para delegación de voto institucional.

---

## 6. Dependencias y Flujo de Datos

- **Consume (declarado en `package.json`):** `@floripa-dignidade/contracts`,
  `@floripa-dignidade/environment-validator`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/identity`, `@floripa-dignidade/shared-state-store`,
  `@floripa-dignidade/telemetry`, `@swc/helpers`, `zod` y `react` (peer).
- **Persistencia destino:** `system_notifications_ledger`, `direct_messages_ledger`,
  `user_presence_ledger`, `communication_groups_ledger` y `group_memberships_ledger` en
  `database/02_ecosystem_operational_ledgers.sql`.
- **Consumido por:** `apps/floripa-dignidade` (`POST /api/presence/sync`, `Ola 6.1`) y
  `tests/src/lib/modules/messaging-engine/MessagingEngineModule.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.3 y Ola 6.1

- **Ruptura cliente/servidor en `usePresenceTransmissionConnector`:** Desacoplada mediante
  `POST /api/presence/sync` en `apps/floripa-dignidade`.
- **Archivos duplicados, barriles wildcard y dependencias sin uso:** Retirados los duplicados
  heredados y `@floripa-dignidade/shared-ui-foundry`, niveladas exportaciones nominales a `v1.8.0`.

### Mejoras Pendientes (Evolutivo Post-Deploy)

1. **Edge Function `deliver-push-signal` y formato `FOLDER_PER_LOCALE`:** Provisionar el endpoint de
   envío Web Push en Supabase Edge Functions y migrar `src/lib/i18n/*.json` al esquema de carpetas
   por idioma (`ADR 0030`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\messaging-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\messaging-engine\MessagingEngineModule.spec.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
```
