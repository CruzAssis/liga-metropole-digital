-- Liga Metrópole SP — regras atualizadas em 16/12/2026.
--
-- NÃO APLICADA automaticamente: aplicar junto com o deploy do front novo.
-- O front antigo chama v2_vagas_fundador, que esta migração remove.
--
-- O que muda em relação a 20261216120000_v2_liga_ano_todo.sql:
--   * SEM limite de inscritos: acaba o teto de 30 fundadores por ranking e o
--     teto de 60 com fila de espera (waitlist) na aprovação.
--   * Fundador = time aprovado de quem entrou até 28/02/2027 (antes de
--     01/03/2027 no fuso de São Paulo), sem pagar inscrição. R$ 99/mês por time.
--   * Inscrições abertas só no Setor Norte: v2_inscrever_time recusa os outros
--     setores (Sul, Leste, Oeste e Guarulhos ficam na lista de interesse).
--   * v2_vagas_fundador deixa de existir (não há vagas para contar).
--
-- Esta migração NÃO mexe em dados existentes: times hoje em 'waitlist' ou
-- aprovados antes do prazo sem selo de fundador precisam de revisão manual da
-- organização antes de qualquer correção em produção.

-- ---------------------------------------------------------------------------
-- 1. Inscrição: só Setor Norte por enquanto
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_inscrever_time(
  _nome text,
  _zona public.zona_enum,
  _modalidade public.modalidade_enum,
  _mandos_por_mes smallint,
  _bairro text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _id uuid;
  _tipo text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Entre na sua conta para inscrever o time.';
  END IF;
  IF coalesce(trim(_nome), '') = '' THEN
    RAISE EXCEPTION 'Informe o nome do time.';
  END IF;
  IF _zona IS NULL OR _zona::text <> 'norte' THEN
    RAISE EXCEPTION 'As inscrições estão abertas só para o Setor Norte por enquanto. Os outros setores entram pela lista de interesse no Instagram @ligametropole.';
  END IF;
  IF _modalidade IS NULL THEN
    RAISE EXCEPTION 'Escolha a modalidade: campo, fut 7 ou salão.';
  END IF;
  IF _mandos_por_mes IS NULL OR _mandos_por_mes NOT BETWEEN 0 AND 4 THEN
    RAISE EXCEPTION 'Informe quantas vezes por mês o time tem o campo ou a quadra (0 a 4).';
  END IF;
  IF EXISTS (SELECT 1 FROM public.teams WHERE manager_id = auth.uid() AND modalidade = _modalidade) THEN
    RAISE EXCEPTION 'Você já é responsável por um time nessa modalidade.';
  END IF;

  _tipo := CASE
             WHEN _mandos_por_mes >= 4 THEN 'host'
             WHEN _mandos_por_mes >= 1 THEN 'mixed'
             ELSE 'visitor'
           END;

  INSERT INTO public.teams (name, short_name, manager_id, registration_type, status,
                            zona, modalidade, mandos_por_mes, bairro)
  VALUES (trim(_nome), left(trim(_nome), 24), auth.uid(), _tipo, 'pending',
          _zona, _modalidade, _mandos_por_mes, nullif(trim(_bairro), ''))
  RETURNING id INTO _id;

  RETURN _id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Aprovação: sem teto, sem fila; fundador só pela data
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_aprovar_time(_team_id uuid, _competition_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _t public.teams%ROWTYPE;
  _c public.competitions%ROWTYPE;
  _fundador boolean;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só a organização aprova times.';
  END IF;

  SELECT * INTO _t FROM public.teams WHERE id = _team_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Time não encontrado.';
  END IF;

  SELECT * INTO _c FROM public.competitions WHERE id = _competition_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Competição não encontrada.';
  END IF;
  IF _c.modalidade <> _t.modalidade THEN
    RAISE EXCEPTION 'Essa competição é de outra modalidade.';
  END IF;
  IF _c.zona IS NOT NULL AND _c.zona <> _t.zona THEN
    RAISE EXCEPTION 'Essa competição é de outro setor.';
  END IF;

  -- Sem limite de inscritos: aprova sempre. Fundador é quem entra até
  -- 28/02/2027, sem teto por ranking, setor ou modalidade.
  _fundador := now() < timestamptz '2027-03-01 00:00:00-03';

  UPDATE public.teams
     SET status = 'approved',
         approved_at = now(),
         competition_id = _competition_id,
         fundador = _fundador,
         fundador_em = CASE WHEN _fundador THEN coalesce(fundador_em, now()) END
   WHERE id = _team_id;

  RETURN 'aprovado';
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Contador de vagas não existe mais
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.v2_vagas_fundador(public.modalidade_enum);

-- Permissões (iguais às da migração v2, reafirmadas por segurança).
REVOKE EXECUTE ON FUNCTION public.v2_inscrever_time(text, public.zona_enum, public.modalidade_enum, smallint, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_aprovar_time(uuid, uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.v2_inscrever_time(text, public.zona_enum, public.modalidade_enum, smallint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_aprovar_time(uuid, uuid) TO authenticated;
