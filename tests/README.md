# 📬 Messaging & Notification Engine (`@floripa-dignidade/messaging-engine`)

**Estatus:** Reference Architecture (OEDP-V18.1)  
**Rol:** Núcleo de Comunicación Institucional, Alertas de Sistema, Web Push PWA, Mensajería Directa
y Presencia.  
**Tags:** `scope:modules`, `type:logic`, `platform:isomorphic`

---

## 1. Misión Arquitectónica

El módulo `@floripa-dignidade/messaging-engine` orquesta la comunicación institucional y comunitaria
del ecosistema Floripa Dignidade sobre las tablas operacionales de Supabase (`public.*_ledger` en
`database/02_ecosystem_operational_ledgers.sql`), estructurado en cinco pilares:

1. **Alertas Institucionales (`SystemNotification`):** Emisión y confirmación de lectura
   (`public.system_notifications_ledger`) con soporte P2P y multidifusión (`GLOBAL_BROADCAST`).
2. **Web Push PWA (`PushPayload`):** Notificaciones hacia el Service Worker de la PWA ciudadana con
   cuotas de visualización.
3. **Mensajería Directa Enhebrada (`DirectMessage`):** Canales P2P privados
   (`public.direct_messages_ledger`) con soft-delete y clasificación de sensibilidad LGPD.
4. **Bandeja Unificada (`UnifiedCitizenInbox`):** Consolidación cronológica descendente
   (`dispatched_at.desc`) de alertas y mensajes en un único snapshot.
5. **Presencia y Gobernanza Grupal (`UserPresence`, `CommunicationGroup`):** Detección de
   disponibilidad, Círculos de Comunicación, membresías y delegación de voto.

---

## 2. Diagrama de Flujo del Módulo

```mermaid
graph TD
    Client[Cliente Web / PWA] -->|usePresenceTransmissionConnector| Store[State Store]
    Client -->|GetUnifiedCitizenInbox| Inbox[Buzón Unificado]
    Inbox -->|BuildInboxQueryFilters| PostgREST[Supabase PostgREST]
    PostgREST --> NotificationsTable[(system_notifications_ledger)]
    PostgREST --> DirectMessagesTable[(direct_messages_ledger)]
    PostgREST --> PresenceTable[(user_presence_ledger)]
    PostgREST --> GroupsTable[(communication_groups_ledger)]
    PostgREST --> MembershipsTable[(group_memberships_ledger)]
```
