# Interaction Engine (`@floripa-dignidade/interaction-engine`)

**Estándar:** OEDP-V18.1 (Source-First & Clean Paths)  
**Versión:** `1.2.0`  
**Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`  
**Normas:** ISO/IEC 11179, ISO/IEC 25010, ISO 20488, ADR 0025 (Resiliencia Offline), ADR 0030
(`FOLDER_PER_LOCALE`), W3C WCAG 2.2.

---

## 1. Propósito y Fronteras

Módulo isomórfico encargado de capturar, validar contra Zod (`PublicReactionSchema`), ponderar de
forma responsable (ISO 20488) y transmitir reacciones cívicas ciudadanas (`-1..1` y `5` intenciones
semánticas: `RESPECT`, `SOLIDARITY`, `SKEPTICISM`, `INDIGNATION`, `TRANSPARENCY`), proveyendo
retroalimentación inmediata mediante Optimistic UI (`usePublicReaction`) y cola de persistencia
offline en navegador.

---

## 2. Ponderación Responsable (ISO 20488) y Caché `[0, 1]`

- **Interacción Anónima (`0.1`):** Registra señales ciudadanas sin cuenta con peso estadístico
  reducido para proteger la participación inclusiva sin distorsionar auditorías formales.
- **Interacción Identificada (`1.0 + identityTrustWeightScoreNumeric`, hasta `2.0`):** Suma el
  coeficiente de confianza de `IUserIdentity` (`@floripa-dignidade/contracts`).
- **Normalización hacia `@floripa-dignidade/shared-state-store`:** `NormalizeOptimisticImpactScore`
  normaliza el peso calculado `[0.1..2.0]` al intervalo estricto `[0, 1]` antes de invocar
  `CacheImpactIndicatorAction`, preservando la integridad de `ImpactCacheStateSchema` al rehidratar.

---

## 3. Resiliencia de Red y Cola Offline (`ADR 0025`)

- `ExecutePublicReactionFlow` admite rutas relativas internas (`/api/...`) y URLs `https://`.
- `TransmitPublicReactionToCloud` aplica `AbortSignal.timeout(8000)` y propaga la cabecera
  `X-Floripa-Correlation-ID`.
- Sin conectividad (`!isNetworkOnlineBoolean`), `OfflineReactionQueueStorage` persiste el payload
  validado en `localStorage` junto con `IncrementPendingQueueAction()`, y
  `ReconcilePendingOfflineReactions` drena la cola al recuperar conexión.

---

## 4. Estructura Modular

```text
src/
├── index.ts
└── lib/
    ├── i18n/
    │   ├── InteractionEngineI18n.schema.ts
    │   ├── ResolveInteractionDictionary.ts
    │   └── {pt-BR, es-ES, en-US}/interaction.json
    ├── schemas/
    │   └── PublicReaction.schema.ts
    └── logic/
        ├── ProcessPublicReactionTransaction.ts
        ├── atomic/
        │   ├── BuildPublicReactionPayload.ts
        │   ├── CalculateOptimisticConsensus.ts
        │   ├── ExecutePublicReactionFlow.ts
        │   ├── ExecutePublicReactionFlowHelpers.ts
        │   ├── OfflineReactionQueueStorage.ts
        │   ├── ReconcilePendingOfflineReactions.ts
        │   └── TransmitPublicReactionToCloud.ts
        └── hooks/
            ├── usePublicReaction.ts
            └── usePublicReactionHelpers.ts
```

---

## 5. Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/interaction-engine --parallel=1
pnpm test:unit
```
