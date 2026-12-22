-- Travas de segurança do banco. Falha (RAISE EXCEPTION) se alguma porta antiga voltar a abrir.
--
-- Só lê o catálogo, não muda nada: pode rodar em produção.
-- Uso: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f scripts/security-assert.sql

------------------------------------------------------------------------
-- 1. Toda tabela em `public` tem RLS ligado.
------------------------------------------------------------------------
DO $$
DECLARE
  bad text;
BEGIN
  SELECT string_agg(c.relname, ', ')
    INTO bad
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Tabelas sem RLS: %', bad;
  END IF;
END $$;

------------------------------------------------------------------------
-- 2. A chave pública não alcança tabela nenhuma, nem por coluna. O app usa só as funções v2_*.
--    Precisa abrir uma tabela de propósito? Acrescente-a na lista, com o motivo.
------------------------------------------------------------------------
DO $$
DECLARE
  liberadas text[] := ARRAY[]::text[];
  bad text;
BEGIN
  SELECT string_agg(DISTINCT format('%s (%s, %s)', table_name, grantee, privilege_type), '; ')
    INTO bad
    FROM information_schema.column_privileges
   WHERE table_schema = 'public'
     AND grantee IN ('anon', 'authenticated', 'PUBLIC')
     AND NOT (table_name = ANY (liberadas));
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Tabelas acessíveis direto pela chave pública: %', bad;
  END IF;
END $$;

------------------------------------------------------------------------
-- 3. Sem login, só as funções públicas de propósito podem ser chamadas entre as SECURITY DEFINER.
------------------------------------------------------------------------
DO $$
DECLARE
  publicas text[] := ARRAY['v2_ranking', 'v2_times_do_setor', 'v2_jogos_do_time', 'v2_craque_opcoes'];
  bad text;
BEGIN
  SELECT string_agg(p.oid::regprocedure::text, ', ')
    INTO bad
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.prosecdef
     AND has_function_privilege('anon', p.oid, 'EXECUTE')
     AND NOT (p.proname = ANY (publicas));
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Funções SECURITY DEFINER abertas sem login: %', bad;
  END IF;
END $$;

------------------------------------------------------------------------
-- 4. Toda função do painel da organização confere se quem chama é admin.
------------------------------------------------------------------------
DO $$
DECLARE
  bad text;
BEGIN
  SELECT string_agg(p.oid::regprocedure::text, ', ')
    INTO bad
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname LIKE 'v2\_admin\_%'
     AND p.prosrc NOT LIKE '%v2_sou_admin()%';
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Funções de admin sem conferência: %', bad;
  END IF;
END $$;

SELECT 'security-assert.sql: OK' AS resultado;
