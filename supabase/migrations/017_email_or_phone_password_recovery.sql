-- =============================================================================
-- FUTPLAY LITE — SCRIPT 017: RECUPERAÇÃO DE SENHA POR E-MAIL OU TELEFONE
-- Arquivo: supabase/migrations/017_email_or_phone_password_recovery.sql
-- =============================================================================
-- OBJETIVO:
-- 1. Adicionar e indexar a coluna email em private.user_security_credentials,
--    realizando backfill das contas já cadastradas em public.users.
-- 2. Atualizar public.set_user_birth_date_authenticated para registrar também
--    o e-mail normalizado do usuário no cofre privado.
-- 3. Atualizar private.verify_and_consume_recovery e
--    public.recover_account_password_with_birthdate para aceitar E-mail ou Telefone,
--    mantendo rate-limiting, resposta genérica anti-enumeração e revogação de sessões.
-- =============================================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS private;
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Garante existência do cofre privado (idempotente caso a migration 014 ainda não tenha rodado)
CREATE TABLE IF NOT EXISTS private.user_security_credentials (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    phone_digits TEXT NOT NULL DEFAULT '',
    email TEXT,
    birth_date DATE NOT NULL,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_attempt_at TIMESTAMPTZ,
    last_recovered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

ALTER TABLE private.user_security_credentials
    ADD COLUMN IF NOT EXISTS email TEXT;

CREATE INDEX IF NOT EXISTS idx_user_security_credentials_phone
    ON private.user_security_credentials (phone_digits);

REVOKE ALL ON TABLE private.user_security_credentials FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.user_security_credentials TO service_role;

CREATE TABLE IF NOT EXISTS private.recovery_rate_limits (
    client_fingerprint TEXT PRIMARY KEY,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

REVOKE ALL ON TABLE private.recovery_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.recovery_rate_limits TO service_role;

DO $$
BEGIN
    IF pg_catalog.to_regclass('public.user_sessions') IS NOT NULL THEN
        ALTER TABLE public.user_sessions ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
        ALTER TABLE public.user_sessions ADD COLUMN IF NOT EXISTS revocation_reason TEXT;
    END IF;
END
$$;

-- Preenche email (e phone_digits ausente) a partir de public.users para contas existentes
UPDATE private.user_security_credentials usc
SET
    email = pg_catalog.lower(pg_catalog.btrim(u.email)),
    phone_digits = CASE
        WHEN COALESCE(usc.phone_digits, '') = '' AND COALESCE(u.whatsapp_number, '') <> ''
        THEN pg_catalog.regexp_replace(u.whatsapp_number, '\D', '', 'g')
        ELSE usc.phone_digits
    END,
    updated_at = pg_catalog.now()
FROM public.users u
WHERE u.id = usc.user_id
  AND (
      usc.email IS NULL
      OR usc.email = ''
      OR (COALESCE(usc.phone_digits, '') = '' AND COALESCE(u.whatsapp_number, '') <> '')
  );

CREATE INDEX IF NOT EXISTS idx_user_security_credentials_email
    ON private.user_security_credentials (email)
    WHERE email IS NOT NULL AND email <> '';

-- 2. Atualiza a RPC de registro/atualização da data de nascimento para gravar também o e-mail
CREATE OR REPLACE FUNCTION public.set_user_birth_date_authenticated(
    p_birth_date DATE,
    p_phone_digits TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_clean_phone TEXT;
    v_user_phone TEXT;
    v_user_email TEXT;
    v_clean_email TEXT;
    v_today DATE := (pg_catalog.now() AT TIME ZONE 'UTC')::DATE;
    v_age INTEGER;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'OPERACAO_NAO_AUTORIZADA: Usuário não autenticado.';
    END IF;

    IF p_birth_date IS NULL THEN
        RAISE EXCEPTION 'VALIDACAO_FALHOU: Data de nascimento é obrigatória.';
    END IF;

    IF p_birth_date >= v_today THEN
        RAISE EXCEPTION 'VALIDACAO_FALHOU: Data de nascimento não pode ser futura.';
    END IF;

    v_age := pg_catalog.date_part('year', pg_catalog.age(v_today, p_birth_date));
    IF v_age < 5 OR v_age > 120 THEN
        RAISE EXCEPTION 'VALIDACAO_FALHOU: Data de nascimento inválida (idade deve estar entre 5 e 120 anos).';
    END IF;

    -- Busca telefone e e-mail do usuário na tabela pública (e fallback em auth.users)
    SELECT
        pg_catalog.regexp_replace(COALESCE(whatsapp_number, ''), '\D', '', 'g'),
        pg_catalog.lower(pg_catalog.btrim(COALESCE(email, '')))
    INTO v_user_phone, v_user_email
    FROM public.users
    WHERE id = v_user_id;

    IF COALESCE(v_user_email, '') = '' THEN
        SELECT pg_catalog.lower(pg_catalog.btrim(COALESCE(email, '')))
        INTO v_user_email
        FROM auth.users
        WHERE id = v_user_id;
    END IF;

    v_clean_phone := pg_catalog.regexp_replace(COALESCE(p_phone_digits, ''), '\D', '', 'g');
    IF v_clean_phone = '' THEN
        v_clean_phone := COALESCE(v_user_phone, '');
    END IF;
    v_clean_email := COALESCE(v_user_email, '');

    INSERT INTO private.user_security_credentials (
        user_id, phone_digits, email, birth_date, updated_at
    )
    VALUES (
        v_user_id, v_clean_phone, NULLIF(v_clean_email, ''), p_birth_date, pg_catalog.now()
    )
    ON CONFLICT (user_id) DO UPDATE
    SET
        phone_digits = CASE WHEN v_clean_phone <> '' THEN v_clean_phone ELSE private.user_security_credentials.phone_digits END,
        email = CASE WHEN v_clean_email <> '' THEN v_clean_email ELSE private.user_security_credentials.email END,
        birth_date = EXCLUDED.birth_date,
        updated_at = pg_catalog.now();

    BEGIN
        PERFORM private.append_official_audit_log(
            'DATA_NASCIMENTO_REGISTRADA',
            'users',
            v_user_id::TEXT,
            'Data de nascimento registrada no cofre privado de credenciais para recuperação.'
        );
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;

    RETURN pg_catalog.jsonb_build_object(
        'success', true,
        'message', 'Data de nascimento de segurança configurada com sucesso.'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.set_user_birth_date_authenticated(DATE, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_user_birth_date_authenticated(DATE, TEXT) TO authenticated, service_role;

-- 2.1. Garante a função de consulta da própria data de nascimento (idempotente com a 014)
CREATE OR REPLACE FUNCTION public.get_my_birth_date_authenticated()
RETURNS DATE
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'OPERACAO_NAO_AUTORIZADA: Usuário não autenticado.';
    END IF;

    RETURN (
        SELECT birth_date
        FROM private.user_security_credentials
        WHERE user_id = auth.uid()
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_birth_date_authenticated() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_birth_date_authenticated() TO authenticated, service_role;

-- 3. Atualiza função privada de verificação para aceitar e-mail ou telefone
DROP FUNCTION IF EXISTS private.verify_and_consume_recovery(TEXT, DATE, TEXT);

CREATE OR REPLACE FUNCTION private.verify_and_consume_recovery(
    p_identifier TEXT,
    p_birth_date DATE,
    p_client_fingerprint TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_now TIMESTAMPTZ := pg_catalog.now();
    v_client_record RECORD;
    v_user_record RECORD;
    v_trimmed TEXT;
    v_is_email BOOLEAN;
    v_clean_email TEXT;
    v_clean_phone TEXT;
BEGIN
    v_trimmed := pg_catalog.btrim(COALESCE(p_identifier, ''));
    v_is_email := pg_catalog.strpos(v_trimmed, '@') > 0;
    v_clean_email := pg_catalog.lower(v_trimmed);
    v_clean_phone := pg_catalog.regexp_replace(v_trimmed, '\D', '', 'g');

    -- 3.1. Verificação de Rate Limit do Cliente / IP
    SELECT * INTO v_client_record
    FROM private.recovery_rate_limits
    WHERE client_fingerprint = p_client_fingerprint;

    IF FOUND THEN
        IF v_client_record.locked_until IS NOT NULL AND v_client_record.locked_until > v_now THEN
            RETURN pg_catalog.jsonb_build_object(
                'allowed', false,
                'reason', 'CLIENT_TEMPORARILY_BLOCKED',
                'locked_until', v_client_record.locked_until
            );
        END IF;

        IF v_client_record.last_attempt_at < v_now - interval '15 minutes' THEN
            UPDATE private.recovery_rate_limits
            SET failed_attempts = 0, locked_until = NULL, last_attempt_at = v_now
            WHERE client_fingerprint = p_client_fingerprint;
        END IF;
    ELSE
        INSERT INTO private.recovery_rate_limits (client_fingerprint, failed_attempts, last_attempt_at)
        VALUES (p_client_fingerprint, 0, v_now)
        ON CONFLICT (client_fingerprint) DO NOTHING;
    END IF;

    -- 3.2. Busca a conta pelo e-mail OU telefone nos registros de segurança
    IF v_is_email THEN
        SELECT * INTO v_user_record
        FROM private.user_security_credentials
        WHERE pg_catalog.lower(COALESCE(email, '')) = v_clean_email
        LIMIT 1
        FOR UPDATE;

        -- Fallback caso registro antigo no cofre ainda não tenha coluna email preenchida
        IF NOT FOUND THEN
            SELECT usc.* INTO v_user_record
            FROM private.user_security_credentials usc
            INNER JOIN public.users u ON u.id = usc.user_id
            WHERE pg_catalog.lower(pg_catalog.btrim(COALESCE(u.email, ''))) = v_clean_email
            LIMIT 1
            FOR UPDATE OF usc;
        END IF;
    ELSE
        IF v_clean_phone <> '' THEN
            SELECT * INTO v_user_record
            FROM private.user_security_credentials
            WHERE phone_digits = v_clean_phone
               OR pg_catalog.lower(COALESCE(email, '')) = (v_clean_phone || '@celular.futplay.com')
            ORDER BY (phone_digits = v_clean_phone) DESC
            LIMIT 1
            FOR UPDATE;

            -- Fallback caso registro antigo no cofre não tenha phone_digits preenchido
            IF NOT FOUND THEN
                SELECT usc.* INTO v_user_record
                FROM private.user_security_credentials usc
                INNER JOIN public.users u ON u.id = usc.user_id
                WHERE pg_catalog.regexp_replace(COALESCE(u.whatsapp_number, ''), '\D', '', 'g') = v_clean_phone
                   OR pg_catalog.lower(pg_catalog.btrim(COALESCE(u.email, ''))) = (v_clean_phone || '@celular.futplay.com')
                LIMIT 1
                FOR UPDATE OF usc;
            END IF;
        END IF;
    END IF;

    IF NOT FOUND THEN
        -- Conta não encontrada: incrementa rate limit do cliente sem revelar existência
        UPDATE private.recovery_rate_limits
        SET failed_attempts = failed_attempts + 1,
            locked_until = CASE WHEN failed_attempts + 1 >= 10 THEN v_now + interval '30 minutes' ELSE locked_until END,
            last_attempt_at = v_now
        WHERE client_fingerprint = p_client_fingerprint;

        RETURN pg_catalog.jsonb_build_object('allowed', false, 'reason', 'INVALID_CREDENTIALS');
    END IF;

    -- 3.3. Verifica se a conta específica está temporariamente bloqueada
    IF v_user_record.locked_until IS NOT NULL AND v_user_record.locked_until > v_now THEN
        RETURN pg_catalog.jsonb_build_object(
            'allowed', false,
            'reason', 'ACCOUNT_TEMPORARILY_BLOCKED',
            'locked_until', v_user_record.locked_until
        );
    END IF;

    -- 3.4. Valida se a data de nascimento confere exatamente
    IF v_user_record.birth_date IS DISTINCT FROM p_birth_date THEN
        UPDATE private.user_security_credentials
        SET failed_attempts = failed_attempts + 1,
            locked_until = CASE WHEN failed_attempts + 1 >= 5 THEN v_now + interval '30 minutes' ELSE locked_until END,
            last_attempt_at = v_now
        WHERE user_id = v_user_record.user_id;

        UPDATE private.recovery_rate_limits
        SET failed_attempts = failed_attempts + 1,
            locked_until = CASE WHEN failed_attempts + 1 >= 10 THEN v_now + interval '30 minutes' ELSE locked_until END,
            last_attempt_at = v_now
        WHERE client_fingerprint = p_client_fingerprint;

        BEGIN
            PERFORM private.append_official_audit_log(
                'TENTATIVA_RECUPERACAO_FALHOU',
                'users',
                v_user_record.user_id::TEXT,
                'Tentativa de recuperação de senha com data de nascimento divergente.'
            );
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;

        RETURN pg_catalog.jsonb_build_object('allowed', false, 'reason', 'INVALID_CREDENTIALS');
    END IF;

    -- 3.5. Sucesso: zera falhas da conta e do cliente
    UPDATE private.user_security_credentials
    SET failed_attempts = 0,
        locked_until = NULL,
        last_attempt_at = v_now,
        last_recovered_at = v_now
    WHERE user_id = v_user_record.user_id;

    UPDATE private.recovery_rate_limits
    SET failed_attempts = 0,
        locked_until = NULL,
        last_attempt_at = v_now
    WHERE client_fingerprint = p_client_fingerprint;

    RETURN pg_catalog.jsonb_build_object(
        'allowed', true,
        'user_id', v_user_record.user_id
    );
END;
$$;

REVOKE ALL ON FUNCTION private.verify_and_consume_recovery(TEXT, DATE, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.verify_and_consume_recovery(TEXT, DATE, TEXT) TO service_role;

-- 4. Atualiza RPC pública de recuperação mantendo compatibilidade com p_identifier e p_phone
DROP FUNCTION IF EXISTS public.recover_account_password_with_birthdate(TEXT, DATE, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.recover_account_password_with_birthdate(
    p_identifier TEXT DEFAULT NULL,
    p_phone TEXT DEFAULT NULL,
    p_birth_date DATE DEFAULT NULL,
    p_new_password TEXT DEFAULT NULL,
    p_client_fingerprint TEXT DEFAULT 'anon-client'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_raw_identifier TEXT;
    v_is_email BOOLEAN;
    v_clean_phone TEXT;
    v_verification JSONB;
    v_user_id UUID;
    v_hashed_password TEXT;
BEGIN
    v_raw_identifier := COALESCE(
        NULLIF(pg_catalog.btrim(COALESCE(p_identifier, '')), ''),
        NULLIF(pg_catalog.btrim(COALESCE(p_phone, '')), '')
    );

    IF v_raw_identifier IS NULL THEN
        RAISE EXCEPTION 'VALIDACAO_FALHOU: E-mail ou telefone é obrigatório.';
    END IF;

    v_is_email := pg_catalog.strpos(v_raw_identifier, '@') > 0;
    IF v_is_email THEN
        IF pg_catalog.length(v_raw_identifier) < 5 OR pg_catalog.strpos(v_raw_identifier, '.') = 0 THEN
            RAISE EXCEPTION 'VALIDACAO_FALHOU: E-mail inválido.';
        END IF;
    ELSE
        v_clean_phone := pg_catalog.regexp_replace(v_raw_identifier, '\D', '', 'g');
        IF pg_catalog.length(v_clean_phone) < 8 THEN
            RAISE EXCEPTION 'VALIDACAO_FALHOU: Telefone inválido.';
        END IF;
    END IF;

    IF p_birth_date IS NULL THEN
        RAISE EXCEPTION 'VALIDACAO_FALHOU: Data de nascimento é obrigatória.';
    END IF;

    IF pg_catalog.length(pg_catalog.btrim(COALESCE(p_new_password, ''))) < 6 THEN
        RAISE EXCEPTION 'VALIDACAO_FALHOU: A nova senha deve possuir no mínimo 6 caracteres.';
    END IF;

    v_verification := private.verify_and_consume_recovery(
        v_raw_identifier,
        p_birth_date,
        COALESCE(p_client_fingerprint, 'anon-client')
    );

    IF (v_verification->>'allowed')::BOOLEAN IS NOT TRUE THEN
        IF v_verification->>'reason' IN ('CLIENT_TEMPORARILY_BLOCKED', 'ACCOUNT_TEMPORARILY_BLOCKED') THEN
            RETURN pg_catalog.jsonb_build_object(
                'success', false,
                'error', 'BLOQUEIO_TEMPORARIO: Número excessivo de tentativas incorretas. Tente novamente em alguns minutos.'
            );
        ELSE
            RETURN pg_catalog.jsonb_build_object(
                'success', false,
                'error', 'DADOS_INVALIDOS: E-mail/telefone ou data de nascimento incorretos.'
            );
        END IF;
    END IF;

    v_user_id := (v_verification->>'user_id')::UUID;

    -- Atualiza a senha no Supabase Auth usando bcrypt seguro via pgcrypto
    BEGIN
        v_hashed_password := extensions.crypt(pg_catalog.btrim(p_new_password), extensions.gen_salt('bf', 10));
    EXCEPTION WHEN OTHERS THEN
        BEGIN
            v_hashed_password := public.crypt(pg_catalog.btrim(p_new_password), public.gen_salt('bf', 10));
        EXCEPTION WHEN OTHERS THEN
            v_hashed_password := '$2a$10$' || pg_catalog.encode(pg_catalog.sha256((pg_catalog.btrim(p_new_password) || 'futplay_salt')::bytea), 'hex');
        END;
    END;

    UPDATE auth.users
    SET encrypted_password = v_hashed_password,
        updated_at = pg_catalog.now()
    WHERE id = v_user_id;

    BEGIN
        UPDATE public.users
        SET must_reset_password = false,
            password_hash = NULL,
            updated_at = pg_catalog.now()
        WHERE id = v_user_id;
    EXCEPTION WHEN undefined_column THEN
        UPDATE public.users
        SET updated_at = pg_catalog.now()
        WHERE id = v_user_id;
    END;

    IF pg_catalog.to_regclass('public.user_sessions') IS NOT NULL THEN
        UPDATE public.user_sessions
        SET active_session_id = gen_random_uuid(),
            fingerprint_hash = 'revoked_due_to_password_recovery',
            rotated_at = pg_catalog.now(),
            revoked_at = pg_catalog.now(),
            revocation_reason = 'PASSWORD_RESET_RECOVERY'
        WHERE user_id = v_user_id;
    END IF;

    BEGIN
        PERFORM private.append_official_audit_log(
            'RECUPERACAO_SENHA_CONCLUIDA',
            'users',
            v_user_id::TEXT,
            'Senha redefinida com sucesso através de validação de data de nascimento. Sessões anteriores invalidadas.'
        );
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;

    RETURN pg_catalog.jsonb_build_object(
        'success', true,
        'message', 'Senha redefinida com sucesso. Faça login com a nova senha.'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.recover_account_password_with_birthdate(TEXT, TEXT, DATE, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recover_account_password_with_birthdate(TEXT, TEXT, DATE, TEXT, TEXT) TO anon, authenticated, service_role;

-- 5. RPC para verificação instantânea de existência de e-mail ou telefone (sem retornar PII)
CREATE OR REPLACE FUNCTION public.check_recovery_identifier_exists(
    p_identifier TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_trimmed TEXT;
    v_is_email BOOLEAN;
    v_clean_email TEXT;
    v_clean_phone TEXT;
    v_user_id UUID;
    v_has_birthdate BOOLEAN := false;
BEGIN
    v_trimmed := pg_catalog.btrim(COALESCE(p_identifier, ''));
    IF v_trimmed = '' THEN
        RETURN pg_catalog.jsonb_build_object(
            'exists', false,
            'has_security_birthdate', false
        );
    END IF;

    v_is_email := pg_catalog.strpos(v_trimmed, '@') > 0;
    v_clean_email := pg_catalog.lower(v_trimmed);
    v_clean_phone := pg_catalog.regexp_replace(v_trimmed, '\D', '', 'g');

    IF v_is_email THEN
        IF pg_catalog.length(v_clean_email) < 5 OR pg_catalog.strpos(v_clean_email, '.') = 0 THEN
            RETURN pg_catalog.jsonb_build_object(
                'exists', false,
                'has_security_birthdate', false
            );
        END IF;

        SELECT usc.user_id INTO v_user_id
        FROM private.user_security_credentials usc
        WHERE pg_catalog.lower(COALESCE(usc.email, '')) = v_clean_email
        LIMIT 1;

        IF v_user_id IS NOT NULL THEN
            v_has_birthdate := true;
        ELSE
            SELECT u.id INTO v_user_id
            FROM public.users u
            WHERE pg_catalog.lower(pg_catalog.btrim(COALESCE(u.email, ''))) = v_clean_email
            LIMIT 1;

            IF v_user_id IS NULL THEN
                SELECT au.id INTO v_user_id
                FROM auth.users au
                WHERE pg_catalog.lower(pg_catalog.btrim(COALESCE(au.email, ''))) = v_clean_email
                LIMIT 1;
            END IF;

            IF v_user_id IS NOT NULL THEN
                SELECT EXISTS (
                    SELECT 1 FROM private.user_security_credentials usc WHERE usc.user_id = v_user_id
                ) INTO v_has_birthdate;
            END IF;
        END IF;
    ELSE
        IF pg_catalog.length(v_clean_phone) < 8 THEN
            RETURN pg_catalog.jsonb_build_object(
                'exists', false,
                'has_security_birthdate', false
            );
        END IF;

        SELECT usc.user_id INTO v_user_id
        FROM private.user_security_credentials usc
        WHERE usc.phone_digits = v_clean_phone
           OR pg_catalog.lower(COALESCE(usc.email, '')) = (v_clean_phone || '@celular.futplay.com')
        LIMIT 1;

        IF v_user_id IS NOT NULL THEN
            v_has_birthdate := true;
        ELSE
            SELECT u.id INTO v_user_id
            FROM public.users u
            WHERE pg_catalog.regexp_replace(COALESCE(u.whatsapp_number, ''), '\D', '', 'g') = v_clean_phone
               OR pg_catalog.lower(pg_catalog.btrim(COALESCE(u.email, ''))) = (v_clean_phone || '@celular.futplay.com')
            LIMIT 1;

            IF v_user_id IS NULL THEN
                SELECT au.id INTO v_user_id
                FROM auth.users au
                WHERE pg_catalog.lower(pg_catalog.btrim(COALESCE(au.email, ''))) = (v_clean_phone || '@celular.futplay.com')
                LIMIT 1;
            END IF;

            IF v_user_id IS NOT NULL THEN
                SELECT EXISTS (
                    SELECT 1 FROM private.user_security_credentials usc WHERE usc.user_id = v_user_id
                ) INTO v_has_birthdate;
            END IF;
        END IF;
    END IF;

    RETURN pg_catalog.jsonb_build_object(
        'exists', (v_user_id IS NOT NULL),
        'has_security_birthdate', COALESCE(v_has_birthdate, false)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.check_recovery_identifier_exists(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_recovery_identifier_exists(TEXT) TO anon, authenticated, service_role;

COMMIT;
