-- Liga Metrópole SP — travas de seguranca antes do lancamento (21/12/2026).
--
-- O app v2 nunca le nem grava tabela direto: tudo passa pelas funcoes v2_*, que conferem quem
-- esta pedindo. Mas as permissoes do app antigo continuavam abertas, e com a chave publica (que
-- viaja no navegador) mais um login qualquer dava para, sem passar pelo app:
--   * diretor aprovar o proprio time, virar fundador e trocar de setor (UPDATE em teams);
--   * criar time ja aprovado (INSERT em teams);
--   * jogador entrar em qualquer time sem codigo e se marcar como verificado (UPDATE em athletes);
--   * votar no craque fora do prazo ou em si mesmo (INSERT em supporter_votes);
--   * qualquer pessoa, sem login, baixar a lista de nomes de todos os jogadores (SELECT em athletes).
--
-- A partir daqui a porta e uma so: as funcoes v2_*. Nada e apagado e nenhuma regra (policy) sai.
-- Quem usa a service_role ou o SQL Editor do Supabase nao muda em nada.
--
-- Se um dia uma tela precisar ler tabela direto, libere so aquela tabela e so as colunas
-- necessarias, por exemplo:  GRANT SELECT (id, name) ON public.teams TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Tabelas e views: sem acesso direto pela chave publica
-- ---------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Tabela nova tambem nasce fechada.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Fotos: so imagem, com limite de tamanho
-- ---------------------------------------------------------------------------
UPDATE storage.buckets
   SET file_size_limit = 8 * 1024 * 1024,
       allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
 WHERE id IN ('checkins', 'team-logos', 'athlete-photos');

-- Pode subir foto de check-in quem dirige um dos dois times de um jogo marcado. A pasta e o id
-- do jogo.
CREATE OR REPLACE FUNCTION public.v2_pode_subir_checkin(_pasta text)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR _pasta IS NULL
     OR _pasta !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN false;
  END IF;
  SELECT * INTO _m FROM public.matches WHERE id = _pasta::uuid;
  RETURN FOUND
     AND _m.status IN ('scheduled', 'live')
     AND (public.v2_e_diretor(_m.host_team_id) OR public.v2_e_diretor(_m.visitor_team_id));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.v2_pode_subir_checkin(text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.v2_pode_subir_checkin(text) TO authenticated;

DROP POLICY IF EXISTS "checkins upload logado" ON storage.objects;
DROP POLICY IF EXISTS "checkins upload do diretor" ON storage.objects;
CREATE POLICY "checkins upload do diretor"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'checkins'
    AND public.v2_pode_subir_checkin((storage.foldername(name))[1])
  );

-- O bucket e publico, entao cada foto abre pelo link. O que sai e a listagem de todas elas por
-- quem nao esta logado.
DROP POLICY IF EXISTS "checkins leitura publica" ON storage.objects;
DROP POLICY IF EXISTS "checkins leitura logado" ON storage.objects;
CREATE POLICY "checkins leitura logado"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'checkins');
