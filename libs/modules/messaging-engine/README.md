# Messaging & Notification Engine (`@floripa-dignidade/messaging-engine`)

**Código:** OEDP-V18.1 / FD-DOM-03  
**Estado:** AUDITADO Y NIVELADO A PRODUCCIÓN  
**Tags:** `scope:modules`, `type:logic`, `platform:isomorphic`  
**Versión:** `1.8.0`  
**Ámbito:** Monorepo `floripa-dignidade`

---

## 1. Propósito Arquitectónico y Alcance

El módulo `@floripa-dignidade/messaging-engine` orquesta la infraestructura de comunicación cívica e
institucional del ecosistema **Floripa Dignidade**, cubriendo 5 subdominios operacionales sobre
Supabase PostgreSQL 17 (`database/02_ecosystem_operational_ledgers.sql`):

1. **Alertas de Sistema (`public.system_notifications_ledger`):** Avisos dirigidos a identidades
   ciudadanas o difusión masiva (`GLOBAL_BROADCAST`), con priorización SRE (`ROUTINE_INFO` a
   `EMERGENCY_BROADCAST`) y ciclo de vida _Soft Delete_.
2. **Notificaciones Web Push PWA (`public.user_presence_ledger`):** Integración con Service Worker
   móvil/escritorio mediante payloads estandarizados y deduplicación por etiquetas.
3. **Mensajería Directa P2P (`public.direct_messages_ledger`):** Conversaciones bilaterales
   enhebradas (`Threads`) con soporte de adjuntos multimedia custodiados en `media-vault`.
4. **Bandeja de Entrada Unificada (`Unified Inbox`):** Consolidación cronológica LIFO de alertas y
   mensajes mediante mappers polimórficos.
5. **Presencia en Tiempo Real y Círculos de Comunicación (`public.communication_groups_ledger`,
   `public.group_memberships_ledger`):** Registro de disponibilidad ciudadana con firma determinista
   y sincronización desacoplada vía `/api/presence/sync`, gobernanza comunitaria y representación
   delegada de voto.

---

## 2. Diagrama de Flujo y Arquitectura Hexagonal

```mermaid
graph TD
    UI[Frontend / Portal Ciudadano] -->|usePresenceTransmissionConnector| PresenceAPI[POST /api/presence/sync]
    PresenceAPI -->|ExecutePresenceSyncTransaction| UpdatePresence[UpdateUserPresence]
    UI -->|GetUnifiedCitizenInbox| InboxOrchestrator[Buzón Unificado]
    UI -->|SendDirectMessage| DMDispatcher[Despachador P2P]
    UI -->|DispatchSystemNotification| SysNotification[Alertas Sistema]

    subgraph MessagingEngineCore [messaging-engine Core]
        InboxOrchestrator --> PostgRESTQueries[Queries con AbortSignal 8s]
        DMDispatcher --> SecurityCheck[Validación Zod + Headers]
        SysNotification --> NotificationLedger[Mappers SQL]
        UpdatePresence --> Signature[CalculatePresenceStateSignature]
    end

    PostgRESTQueries --> Supabase[(Supabase PostgreSQL 17)]
    SecurityCheck --> Supabase
    NotificationLedger --> Supabase
    Signature --> Supabase
```
