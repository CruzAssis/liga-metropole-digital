-- Exclusão do time de teste "MM" (Norte, campo, ranking de visitantes).
--
-- Autorizada por Shelder em 16/12/2026. NÃO foi executada a partir do ambiente
-- de desenvolvimento: não há .env.local nem chave de serviço local.
-- Executar no SQL Editor do Supabase (projeto da Liga), logado como admin.
--
-- Segurança:
--   * só age se existir EXATAMENTE um time aprovado chamado "MM" no Norte,
--     modalidade campo, ranking de visitantes;
--   * aborta se o time tiver qualquer jogo (mandante ou visitante);
--   * guarda cópia integral da linha em public.backup_times_excluidos;
--   * a "exclusão" é reversível: marca status = 'rejected', o que tira o time
--     do ranking público (que só lista 'approved') sem apagar elenco,
--     diretores ou histórico. Para desfazer, ver o bloco no fim do arquivo.
--   * se quiser apagar de vez depois de conferir, há um DELETE comentado no fim.

BEGIN;

CREATE TABLE IF NOT EXISTS public.backup_times_excluidos (
  LIKE public.teams INCLUDING DEFAULTS,
  excluido_em timestamptz NOT NULL DEFAULT now(),
  motivo text
);
-- Tabela interna: ninguém lê pela API pública.
ALTER TABLE public.backup_times_excluidos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.backup_times_excluidos FROM anon, authenticated, PUBLIC;

DO $$
DECLARE
  _id uuid;
  _quantos int;
  _jogos int;
BEGIN
  SELECT count(*), min(id::text)::uuid
    INTO _quantos, _id
    FROM public.teams
   WHERE name = 'MM'
     AND zona = 'norte'
     AND modalidade = 'campo'
     AND ranking_tipo = 'visitantes'
     AND status = 'approved';

  IF _quantos <> 1 THEN
    RAISE EXCEPTION 'Esperava exatamente 1 time MM aprovado (Norte/campo/visitantes); encontrei %. Nada foi alterado.', _quantos;
  END IF;

  SELECT count(*) INTO _jogos
    FROM public.matches
   WHERE host_team_id = _id OR visitor_team_id = _id;

  IF _jogos > 0 THEN
    RAISE EXCEPTION 'Time MM (%) tem % jogo(s). Exclusão abortada para revisão manual.', _id, _jogos;
  END IF;

  INSERT INTO public.backup_times_excluidos
  SELECT t.*, now(), 'Time de teste MM excluído a pedido de Shelder em 16/12/2026'
    FROM public.teams t
   WHERE t.id = _id;

  UPDATE public.teams SET status = 'rejected' WHERE id = _id;

  RAISE NOTICE 'Time MM (%) excluído do ranking (status rejected) e copiado para backup_times_excluidos.', _id;
END $$;

-- Conferência: não deve voltar nenhuma linha.
SELECT id, name, zona, modalidade, ranking_tipo, status
  FROM public.teams
 WHERE name = 'MM' AND zona = 'norte' AND modalidade = 'campo' AND status = 'approved';

COMMIT;

-- ---------------------------------------------------------------------------
-- Para DESFAZER (voltar o MM ao ranking):
--   UPDATE public.teams SET status = 'approved'
--    WHERE id = (SELECT id FROM public.backup_times_excluidos
--                 WHERE name = 'MM' ORDER BY excluido_em DESC LIMIT 1);
--
-- Para APAGAR DE VEZ, só depois de conferir o backup e as dependências
-- (elenco, diretores, avaliações etc. podem sair em cascata):
--   DELETE FROM public.teams
--    WHERE id = (SELECT id FROM public.backup_times_excluidos
--                 WHERE name = 'MM' ORDER BY excluido_em DESC LIMIT 1)
--      AND status = 'rejected';
-- ---------------------------------------------------------------------------
