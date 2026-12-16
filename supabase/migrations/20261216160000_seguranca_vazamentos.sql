-- Correções de segurança da auditoria de 16/12/2026 (aplicadas em produção nesse dia).
-- 1. Perfis de diretores (nome, telefone) não ficam mais públicos.
DROP POLICY IF EXISTS "profiles approved team managers name" ON public.profiles;
-- 2. Código de convite dos times fora da leitura pública (diretor usa get_my_team_invite_code).
DO $$
DECLARE cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ') INTO cols
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'teams' AND column_name <> 'invite_code';
  EXECUTE 'REVOKE SELECT ON public.teams FROM anon, authenticated';
  EXECUTE format('GRANT SELECT (%s) ON public.teams TO anon, authenticated', cols);
END $$;
-- 3. Views passam a respeitar as regras de acesso de quem consulta.
ALTER VIEW public.pagamentos_com_status SET (security_invoker = true);
ALTER VIEW public.atleta_stats SET (security_invoker = true);
-- 4. Rotinas antigas que chamavam endereços que não existem mais.
DO $$ BEGIN
  PERFORM cron.unschedule(jobname) FROM cron.job WHERE jobname IN ('close-voting-hourly', 'wo-checker-daily');
EXCEPTION WHEN undefined_table OR invalid_schema_name THEN NULL; END $$;
