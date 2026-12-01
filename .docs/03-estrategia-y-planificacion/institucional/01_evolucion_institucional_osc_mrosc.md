# 01. EVOLUCIÓN INSTITUCIONAL DE COLECTIVO A OSC (MROSC) Y GOBERNANZA MULTI-TENANT

**Código:** FD-EST-INST-01 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `apps/floripa-dignidade` (`/[locale]/identidad`,
`/[locale]/transparencia`), `apps/content-manager-system` (`src/collections/governance/`),
`@floripa-dignidade/contracts` (`IdentityIdentifiers.schema.ts`, `IdentityDocument.schema.ts`),
`@floripa-dignidade/identity` (`ValidateAccessIntegrity.ts`) y `database/`
(`02_ecosystem_operational_ledgers.sql`, `03_payload_cms_schema.sql`)  
**Normas de Referencia:** Lei Federal 13.019/2014 (MROSC — _Marco Regulatório das Organizações da
Sociedade Civil_), Lei Federal 12.527/2011 (LAI), Lei Federal 13.709/2018 (LGPD), ISO/IEC 11179
(Nomenclatura Técnica), ISO/IEC 25010 (Seguridad y Mantenibilidad), ISO/IEC 27001, W3C WCAG 2.2
Nivel AAA.  
**Última Evidencia Auditada:** `2026-11-22`
(`libs/contracts/src/lib/identity/schemas/{IdentityIdentifiers,IdentityDocument}.schema.ts`,
`database/{02_ecosystem_operational_ledgers,03_payload_cms_schema}.sql`,
`libs/modules/identity/src/lib/logic/ValidateAccessIntegrity.ts`,
`apps/content-manager-system/src/collections/governance/*`,
`apps/floripa-dignidade/src/app/[locale]/identidad/*`,
`apps/floripa-dignidade/src/app/[locale]/transparencia/components/TransparencyMethodologyBanner.tsx`)

---

## 1. Propósito Arquitectónico y Alcance

Este documento establece el marco institucional, jurídico y técnico para la transición de **Floripa
Dignidade** desde un colectivo ciudadano informal hacia una Persona Jurídica formalmente constituida
como **Organización de la Sociedad Civil (OSC — Associação Civil sem Fins Lucrativos)** bajo la
**Ley Federal Brasileña 13.019/2014 (MROSC)**.

La formalización jurídica habilita a la entidad para celebrar acuerdos de colaboración y fomento con
la administración pública (_Termos de Colaboração_ y _Termos de Fomento_), ejecutar auditorías
ciudadanas de alta complejidad y administrar alianzas con sub-organizaciones o unidades
territoriales bajo aislamiento multi-tenant estricto.

### 1.1. Estimación Proyectada de Costos de Formalización Institucional (`[PROYECTADO]`)

_(Cifras administrativas de planificación para constitución legal; no corresponden a datos de
runtime del software)._

| Objeto de Gasto                       | Descripción Técnica y Legal                                                               | Costo Estimado (BRL)  |
| :------------------------------------ | :---------------------------------------------------------------------------------------- | :-------------------- |
| **Registro Notarial**                 | Redacción y registro de Acta de Constitución y Estatuto Social en Cartório.               | `R$ 1.200,00`         |
| **Asesoría Jurídica**                 | Revisión estatutaria de conformidad con la Ley Federal `13.019/2014` (MROSC).             | `R$ 2.500,00`         |
| **Identidad Digital e-CNPJ**          | Certificado Digital A1 institucional para firma de convenios e integración OIDC `gov.br`. | `R$ 250,00`           |
| **Cuenta Bancaria Institucional**     | Apertura de cuenta jurídica dedicada para trazabilidad y recepción de fondos.             | `R$ 0,00` _(Digital)_ |
| **Tributación e Inscripción Inicial** | Inscripción ante Receita Federal (CNPJ) y registro municipal en Florianópolis.            | `R$ 300,00`           |
| **Total Proyectado Base**             | **Suma referencial de formalización inicial**                                             | **`R$ 4.250,00`**     |

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Presencia Institucional y Marco Legal en el Portal Ciudadano

- `[IMPLEMENTADO]` **Página de Identidad Institucional
  (`apps/floripa-dignidade/src/app/[locale]/identidad/`):**
  - `page.tsx`, `IdentityFrameworkCard.tsx`, `IdentityPillarsSection.tsx`,
    `BuildIdentityPageMetadata.ts` y diccionarios trilingües (`pt-BR`, `es-ES`, `en-US`) validados
    por `IdentityPageI18nSchema` con carga resiliente atómica (`LoadIdentityPageDictionary` + 4
    átomos en `logic/atoms/`).
  - Expone públicamente el encuadre regulatorio bajo la **Lei Federal 13.019/2014 (MROSC)**, la
    autonomía política/partidaria, la figura de Asociación Civil sin Fines de Lucro (OSC) y la
    tríada cívica (**Pão, Teto e Lei**), enlazando con `/[locale]/observatorio/gastos-publicos` y
    `/[locale]/denuncia`.
- `[IMPLEMENTADO]` **Sello Metodológico LAI / MROSC / LGPD (`TransparencyMethodologyBanner.tsx`):**
  - Componente Server puro en `/[locale]/transparencia` con contraste WCAG 2.2 AAA (`bg-navy-950`)
    que certifica la independencia editorial y el respaldo legal bajo `Lei 12.527/2011` (LAI),
    `Lei 13.019/2014` (MROSC) y `Lei 13.709/2018` (LGPD).

### 2.2. Cimientos de Multi-Tenancy Jurídico, Validación Fiscal y Rendición de Cuentas

- `[IMPLEMENTADO]` **Colección Multi-Tenant en CMS
  (`apps/content-manager-system/src/collections/governance/` +
  `database/03_payload_cms_schema.sql`):**
  - `OrganizationsCollection` (`public.organizations`): Registra entidades institucionales con
    identidad legal (`institutionalNameLiteral`, `legalIdentificationLiteral` único,
    `institutionalSlugLiteral` único URL-safe), personalización cromática ADR 0029
    (`primaryBrandColorHex`, `secondaryBrandColorHex`, `institutionalLogoIdentifier` $\rightarrow$
    `media-vault`), jerarquía (`isRootOrganizationBoolean`) y ciclo operativo
    (`operationalStatusLiteral`: `'ACTIVE' | 'SUSPENDED' | 'ARCHIVED'`).
  - `OrganizationsAccessPolicy.ts`: Restringe `create`/`update` a
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y `PLATFORM_GLOBAL_MANAGER`, y `delete` exclusivamente
    al auditor.
  - `OrganizationsForensicHooks.ts`: Registra mutaciones `afterChange`/`afterDelete` en telemetría
    SRE (`TelemetrySignalSchema`) con `operatorUserIdentifierLiteral` opaco sin exponer PII.
  - Vínculo referencial en CMS (`database/03_payload_cms_schema.sql`):
    `citizen_users.tenant_organization_identifier_id` y
    `media_vault.organization_owner_identifier_id` referencian `public.organizations(id)`
    (`ON DELETE SET NULL`).
- `[IMPLEMENTADO]` **Contratos Fiscales y Guardián de Jurisdicción (`libs/contracts` +
  `@floripa-dignidade/identity`):**
  - `EnterpriseCnpjSchema` (`IdentityDocument.schema.ts`): Valida inscripciones CNPJ (`14` dígitos)
    mediante algoritmo de dígitos verificadores **Módulo 11** de la Receita Federal y bloqueo de
    secuencias repetidas.
  - `OrganizationIdentifierSchema` (`IdentityIdentifiers.schema.ts`): Tipo nominal
    `'OrganizationIdentifier'` (UUID v4) como eje de aislamiento entre organizaciones (_tenants_).
  - `ValidateAccessIntegrity.ts`: Valida identidad y solicitud (`AccessIntegrityRequestSchema`),
    bloquea accesos cruzados entre organizaciones (`CRITICAL` `CROSS_TENANT_ACCESS_VIOLATION`) salvo
    bypass explícito de `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`, y verifica rango RBAC mediante
    `EvaluateIdentityAuthorityHierarchy`.
- `[IMPLEMENTADO]` **Esquema de Rendición Presupuestaria y Grupos por Organización
  (`database/02_ecosystem_operational_ledgers.sql`):**
  - `public.project_financial_ledger`: Tabla con clave única natural
    `(organization_name_literal, project_name_literal, specification_category_literal, reference_month_year_literal)`,
    `allocated_amount_numeric >= 0`, lectura pública controlada (`SELECT` abierto a
    `anon, authenticated`) y escritura protegida por RLS _Fail-Closed_.
  - `public.communication_groups_ledger`: Incorpora `owner_org_id UUID NOT NULL` indexado por
    `(owner_org_id, operational_status)` para aislar círculos de comunicación por entidad.
- `[PARCIAL]` **Portal de Rendición de Cuentas por Proyecto OSC y Aislamiento Multi-Tenant en el
  Portal Ciudadano:**
  - Aunque `project_financial_ledger` está provisionado en Supabase,
    `/[locale]/observatorio/gastos-publicos` consume únicamente registros municipales de
    `@floripa-dignidade/data-ingestion-engine` y aún no presenta un tablero ciudadano dedicado de
    rendición de cuentas por proyecto/convenio MROSC de la OSC.
  - `ValidateAccessIntegrity` está implementado en `@floripa-dignidade/identity`, pero aún no se
    invoca desde rutas protegidas o APIs multi-tenant de `apps/floripa-dignidade`.
- `[PROYECTADO]` **Constitución Notarial, Certificado Digital e-CNPJ A1 y Federación `gov.br`:**
  - Pendiente de ejecución administrativa/jurídica y posterior enlace con OIDC `gov.br`
    (`.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md`).

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Aislamiento Estricto entre Organizaciones (_Multi-Tenant Enforcement_):**
   - Ninguna operación administrativa o de gestión institucional en `@floripa-dignidade/identity`
     puede cruzar `organizationIdentifier` entre entidades distintas, con la única excepción
     auditada del rol `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`.
   - Todo identificador de jurisdicción en contratos de dominio utiliza el tipo nominal
     `TOrganizationIdentifier` (`OrganizationIdentifierSchema`).
2. **Integridad Fiscal y Transparencia Activa (MROSC / LAI):**
   - Toda inscripción CNPJ ingresada en contratos de dominio debe superar la verificación Módulo 11
     (`EnterpriseCnpjSchema`).
   - Toda partida financiera pública en `public.project_financial_ledger` garantiza montos no
     negativos (`allocated_amount_numeric >= 0`) e ingesta idempotente por clave natural única.
3. **Privacidad LGPD y Resiliencia Lingüística:**
   - Los hooks de auditoría sobre organizaciones (`OrganizationsForensicHooks.ts`) registran
     únicamente identificadores opacos (`operatorUserIdentifierLiteral`), nunca correos electrónicos
     ni PII.
   - La interfaz institucional del Portal (`/[locale]/identidad`) mantiene cascada resiliente de 5
     niveles (ADR 0030) y contraste WCAG 2.2 Nivel AAA.
4. **Fronteras Modulares (`eslint.config.mjs`):**
   - `IdentityIdentifiers.schema.ts` e `IdentityDocument.schema.ts` residen en
     `@floripa-dignidade/contracts` (`scope:contracts`, nodo hoja puro `[]`).
     `ValidateAccessIntegrity` reside en `@floripa-dignidade/identity` (`scope:modules`) consumiendo
     contratos sin importar `apps/*`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Desconexión de Identidad y Validación CNPJ entre CMS (`SERIAL`), Contratos
   (`UUID`) y Ledger Financiero (`VARCHAR`):**
   - `OrganizationsFields.ts` declara `legalIdentificationLiteral` como `type: 'text'` sin validar
     con `EnterpriseCnpjSchema` (permite registrar CNPJs inválidos en el CMS).
   - `database/03_payload_cms_schema.sql` define `organizations.id` como `SERIAL` (`INTEGER`),
     mientras `OrganizationIdentifierSchema`, `ValidateAccessIntegrity.ts` y
     `communication_groups_ledger.owner_org_id` exigen `UUID`; por su parte,
     `project_financial_ledger` (`database/02_`) vincula organizaciones por
     `organization_name_literal` (`VARCHAR(180)`) sin columna `UUID` ni clave foránea hacia
     `organizations`.
2. **`[BRECHA_DETECTADA]` Lectura Pública Irrestricta en `OrganizationsAccessPolicy.ts`:**
   - `read: () => true` permite consultar mediante la API REST/GraphQL de Payload CMS organizaciones
     con `operationalStatusLiteral` en estado `'SUSPENDED'` o `'ARCHIVED'` sin autenticación.
3. **`[BRECHA_DETECTADA]` Tablero Público de Rendición de Cuentas MROSC No Conectado en el Portal:**
   - No existe aún vista en `apps/floripa-dignidade` conectada a `public.project_financial_ledger`
     para exhibir rendición de cuentas por proyecto/convenio de la OSC.
4. **`[BRECHA_DETECTADA]` Deuda Léxica, SRP y Duplicación en `identidad/` y
   `ValidateAccessIntegrity.ts`:**
   - `ValidateAccessIntegrity.ts` (`154` líneas) registra `identityIdentifier` en claro dentro de
     `contextMetadataSnapshot` y conserva comentarios con términos heredados (`SANEADO Zenith`,
     `Internal Swarm`, `Aduana de ADN` `[DEUDA_NOMENCLATURA_PARA_PURGA]`).
   - En `/[locale]/identidad/`: `IdentityPageFallbackDictionaries.ts` (`209` líneas) replica
     manualmente los 3 JSON en TypeScript en lugar de importarlos (con ligera divergencia textual en
     `pt-BR`: omite `"(como a Passarela da Cidadania)"`); `identidad/page.tsx` (`153` líneas) y
     `OrganizationsFields.ts` (`159` líneas) superan `150` líneas; y `BuildIdentityPageMetadata.ts`
     omite `alternates.languages` (`hreflang`).

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts,@floripa-dignidade/identity,@floripa-dignidade/content-manager-system,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm weaver:build
pnpm format:check
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Endurecimiento Inmediato del CMS y Validación CNPJ (Corto Plazo):**
   - Reutilizar `EnterpriseCnpjSchema` dentro de un validador en `OrganizationsFields.ts`
     (admitiendo CNPJ de 14 dígitos o identificador legal explícito según jurisdicción) y filtrar
     `OrganizationsAccessPolicy.read` a `{ operationalStatusLiteral: { equals: 'ACTIVE' } }` para
     peticiones anónimas.
   - Añadir `alternates.languages` (`hreflang`) en `BuildIdentityPageMetadata.ts`, unificar
     `IdentityPageFallbackDictionaries.ts` importando los `.json` locales y purgar los comentarios
     heredados en `ValidateAccessIntegrity.ts`.
2. **Puente de Identidad Multi-Tenant (`UUID`) entre CMS y Ledgers Operacionales (Mediano Plazo):**
   - Incorporar un campo `organizationUuidIdentifier` (UUID v4 inmutable generado al crear registro
     en `organizations` y migrado en `04_*.sql`) para alinear 1:1 a Payload CMS con
     `OrganizationIdentifierSchema`, `ValidateAccessIntegrity`, `communication_groups_ledger` y
     futuras consultas de `project_financial_ledger`.
3. **Portal de Rendición de Cuentas MROSC por Proyecto (Mediano/Largo Plazo):**
   - Exponer en `/[locale]/transparencia` o `/[locale]/identidad` una sección pública paginada
     alimentada por `public.project_financial_ledger` (al constituirse formalmente la OSC y
     aprobarse los primeros proyectos bajo Ley `13.019/2014`), complementando la auditoría de gasto
     municipal de `/observatorio/gastos-publicos`.
