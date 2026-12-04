-- ====================================================================================
-- @file database/04_citizen_credentials_and_sessions.sql
-- @section 04_CITIZEN_AUTH: Citizen Local Credentials & Federated Identities
-- @description Provisionamiento 100% idempotente de credenciales locales PBKDF2-SHA256
-- (con control de bloqueo temporal por intentos fallidos) y vínculos federados
-- OAuth/OIDC (`GOOGLE_IDENTITY`, `APPLE_ID`, `FACEBOOK_IDENTITY`, `GOV_BR_OIDC`)
-- asociados a `public.citizen_identities_ledger` para PostgreSQL 17 (Supabase).
--
-- Protocolo OEDP-V18.1 - Cloud-Primary Architecture (ADR 0015 / ADR 0031 / ADR 0032).
-- Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 27001 y LGPD (Lei 13.709/2018).
--
-- @author Raz Podestá - MetaShark Tech
-- @license UNLICENSED
-- ====================================================================================

-- ------------------------------------------------------------------------------------
-- 1. CREDENCIALES LOCALES DE ACCESO CIUDADANO (`citizen_auth_credentials`)
-- ------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.citizen_auth_credentials (
    -- Bloque 16B / 8B / 4B (alineación física optimizada)
    citizen_id UUID PRIMARY KEY
        CONSTRAINT fk_citizen_auth_credentials_citizen
            REFERENCES public.citizen_identities_ledger(citizen_id)
            ON DELETE CASCADE,
    locked_until_timestamp_iso TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    failed_login_attempts_count INTEGER NOT NULL DEFAULT 0
        CONSTRAINT chk_citizen_auth_failed_attempts_non_negative CHECK (
            failed_login_attempts_count >= 0
        ),

    -- Bloque variable
    hash_algorithm_literal VARCHAR(32) NOT NULL DEFAULT 'PBKDF2_SHA256'
        CONSTRAINT chk_citizen_auth_hash_algorithm_valid CHECK (
            hash_algorithm_literal IN ('PBKDF2_SHA256')
        ),
    password_salt_literal VARCHAR(64) NOT NULL,
    password_hash_literal VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_citizen_auth_credentials_locked_until
    ON public.citizen_auth_credentials(locked_until_timestamp_iso)
    WHERE locked_until_timestamp_iso IS NOT NULL;

REVOKE ALL ON public.citizen_auth_credentials FROM anon, authenticated;

ALTER TABLE public.citizen_auth_credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service_Role_Full_Access_Citizen_Auth_Credentials"
    ON public.citizen_auth_credentials;

CREATE POLICY "Service_Role_Full_Access_Citizen_Auth_Credentials"
    ON public.citizen_auth_credentials
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

-- ------------------------------------------------------------------------------------
-- 2. FUNCIÓN Y DISPARADOR DE ACTUALIZACIÓN TEMPORAL (SECURITY INVOKER)
-- ------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_update_citizen_credentials_timestamp()
RETURNS TRIGGER
SECURITY INVOKER
SET search_path = public, pg_catalog
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_citizen_auth_credentials_update_timestamp
    ON public.citizen_auth_credentials;

CREATE TRIGGER trg_citizen_auth_credentials_update_timestamp
    BEFORE UPDATE ON public.citizen_auth_credentials
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_update_citizen_credentials_timestamp();

-- ------------------------------------------------------------------------------------
-- 3. IDENTIDADES FEDERADAS OAUTH / OIDC (`citizen_federated_identities`)
-- ------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.citizen_federated_identities (
    -- Bloque 16B / 8B
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_id UUID NOT NULL
        CONSTRAINT fk_citizen_federated_identities_citizen
            REFERENCES public.citizen_identities_ledger(citizen_id)
            ON DELETE CASCADE,
    linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Bloque variable (sin índice duplicado sobre UNIQUE)
    provider_identifier VARCHAR(32) NOT NULL
        CONSTRAINT chk_citizen_federated_provider_valid CHECK (
            provider_identifier IN (
                'GOOGLE_IDENTITY',
                'APPLE_ID',
                'FACEBOOK_IDENTITY',
                'GOV_BR_OIDC'
            )
        ),
    provider_subject_identifier VARCHAR(255) NOT NULL,
    provider_email_literal VARCHAR(255),

    CONSTRAINT uq_citizen_federated_provider_subject UNIQUE (
        provider_identifier,
        provider_subject_identifier
    )
);

CREATE INDEX IF NOT EXISTS idx_citizen_federated_identities_citizen_id
    ON public.citizen_federated_identities(citizen_id);

REVOKE ALL ON public.citizen_federated_identities FROM anon, authenticated;

ALTER TABLE public.citizen_federated_identities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service_Role_Full_Access_Citizen_Federated_Identities"
    ON public.citizen_federated_identities;

CREATE POLICY "Service_Role_Full_Access_Citizen_Federated_Identities"
    ON public.citizen_federated_identities
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);
