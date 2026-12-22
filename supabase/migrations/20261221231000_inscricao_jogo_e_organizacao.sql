-- Liga Metrópole SP — o que faltava para abrir inscricao e rodar jogo de verdade (21/12/2026).
--
--   1. WhatsApp do diretor na inscricao (sem ele a Liga nao tem como falar com o time).
--   2. Painel da organizacao: aprovar, recusar, decidir disputa, W.O. e cancelar jogo.
--   3. Jogo que trava: cancelar de comum acordo, corrigir placar antes da confirmacao.
--   4. Fundador pela data em que o time se inscreveu, e nao pela data em que a Liga aprovou.
--   5. So vale ponto jogo da 1a fase (07/03 a 31/10/2027). Pre-temporada pode ser registrada, mas
--      fica fora do ranking.
--   6. Placar sem resposta em 48 h se confirma de hora em hora (antes, uma vez por dia).
--
-- Tudo aditivo: nenhum dado e apagado. O app que esta no ar continua funcionando durante a troca,
-- porque a inscricao antiga (sem WhatsApp) so sai na migration seguinte.

-- ---------------------------------------------------------------------------
-- 1. Colunas novas
-- ---------------------------------------------------------------------------
ALTER TABLE public.competitions ADD COLUMN IF NOT EXISTS primeira_fase_ate date;
COMMENT ON COLUMN public.competitions.starts_at IS 'Abertura da 1a fase. Jogo antes disso nao vale ponto.';
COMMENT ON COLUMN public.competitions.primeira_fase_ate IS 'Ultimo dia da 1a fase. Jogo depois disso nao vale ponto no ranking.';
UPDATE public.competitions
   SET starts_at = coalesce(starts_at, DATE '2027-03-07'),
       primeira_fase_ate = coalesce(primeira_fase_ate, DATE '2027-10-31')
 WHERE season = 2027;

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS cancelamento_pedido_por uuid REFERENCES public.teams (id) ON DELETE SET NULL;
COMMENT ON COLUMN public.matches.cancelamento_pedido_por IS 'Time que pediu para cancelar. O jogo so cai quando o outro concorda.';

-- ---------------------------------------------------------------------------
-- 2. Apoio
-- ---------------------------------------------------------------------------

-- Numero so com digitos e 55 na frente. NULL quando nao parece celular ou fixo com DDD.
CREATE OR REPLACE FUNCTION public.v2_whatsapp(_numero text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE
           WHEN d ~ '^55[1-9][1-9][0-9]{8,9}$' THEN d
           WHEN d ~ '^[1-9][1-9][0-9]{8,9}$' THEN '55' || d
         END
    FROM (SELECT regexp_replace(regexp_replace(coalesce(_numero, ''), '\D', '', 'g'), '^0+', '') AS d) x;
$$;

CREATE OR REPLACE FUNCTION public.v2_sou_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin');
$$;

-- O jogo cai dentro da 1a fase da competicao? (data de Sao Paulo)
CREATE OR REPLACE FUNCTION public.v2_vale_ponto(_competition_id uuid, _quando timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT coalesce((_quando AT TIME ZONE 'America/Sao_Paulo')::date >= c.starts_at, true)
     AND coalesce((_quando AT TIME ZONE 'America/Sao_Paulo')::date <= c.primeira_fase_ate, true)
    FROM public.competitions c
   WHERE c.id = _competition_id;
$$;

-- Jogos marcados do time que valem ponto na semana (segunda a domingo, horario de Sao Paulo).
CREATE OR REPLACE FUNCTION public.v2_jogos_na_semana(_team_id uuid, _quando timestamptz, _com_convites boolean, _exceto uuid DEFAULT NULL)
RETURNS int
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT count(*)::int
    FROM public.matches m
   WHERE _team_id IN (m.host_team_id, m.visitor_team_id)
     AND m.temporada IS NOT NULL
     AND m.stage = 'group'
     AND m.id IS DISTINCT FROM _exceto
     AND m.status <> 'cancelled'
     AND (_com_convites OR m.status <> 'proposed')
     AND public.v2_vale_ponto(m.competition_id, m.scheduled_at)
     AND date_trunc('week', m.scheduled_at AT TIME ZONE 'America/Sao_Paulo')
         = date_trunc('week', _quando AT TIME ZONE 'America/Sao_Paulo');
$$;

CREATE OR REPLACE FUNCTION public.v2_registrar_acao(_acao text, _tipo text, _id uuid, _detalhes jsonb)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO public.admin_audit_log (actor_id, actor_email, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), (SELECT email FROM auth.users WHERE id = auth.uid()), _acao, _tipo, _id::text, coalesce(_detalhes, '{}'));
$$;

-- ---------------------------------------------------------------------------
-- 3. Conta e inscricao
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.v2_minha_conta();
CREATE FUNCTION public.v2_minha_conta()
RETURNS TABLE (nome text, tipo text, email text, whatsapp text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p.full_name, p.profile_type, u.email::text, public.v2_whatsapp(coalesce(p.whatsapp, p.phone))
    FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id
   WHERE u.id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.v2_definir_conta(_tipo text, _nome text, _whatsapp text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _fone text := public.v2_whatsapp(_whatsapp);
BEGIN
  IF coalesce(trim(_whatsapp), '') <> '' AND _fone IS NULL THEN
    RAISE EXCEPTION 'Confira o WhatsApp: informe o DDD e o número.';
  END IF;
  IF _fone IS NULL AND EXISTS (
    SELECT 1 FROM public.teams WHERE manager_id = auth.uid() AND status <> 'rejected'
  ) THEN
    RAISE EXCEPTION 'Quem dirige time na Liga precisa deixar um WhatsApp.';
  END IF;
  PERFORM public.v2_definir_conta(_tipo, _nome);
  UPDATE public.profiles SET whatsapp = _fone, phone = _fone WHERE id = auth.uid();
END;
$$;

-- Inscricao com WhatsApp. Time recusado pode ser inscrito de novo: volta para a analise com os
-- dados novos, em vez de travar em "voce ja e responsavel por um time".
CREATE OR REPLACE FUNCTION public.v2_inscrever_time(
  _nome text,
  _zona public.zona_enum,
  _modalidade public.modalidade_enum,
  _mandos_por_mes smallint,
  _bairro text,
  _whatsapp text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _id uuid;
  _tipo text;
  _time text := left(trim(coalesce(_nome, '')), 60);
  _fone text := public.v2_whatsapp(_whatsapp);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Entre na sua conta para inscrever o time.';
  END IF;
  IF length(_time) < 2 THEN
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
  IF _fone IS NULL THEN
    RAISE EXCEPTION 'Informe seu WhatsApp com DDD. É por ele que a Liga fala com o time.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.teams
     WHERE manager_id = auth.uid() AND modalidade = _modalidade AND status <> 'rejected'
  ) THEN
    RAISE EXCEPTION 'Você já é responsável por um time nessa modalidade.';
  END IF;

  _tipo := CASE
             WHEN _mandos_por_mes >= 4 THEN 'host'
             WHEN _mandos_por_mes >= 1 THEN 'mixed'
             ELSE 'visitor'
           END;

  UPDATE public.teams
     SET name = _time, short_name = left(_time, 24), registration_type = _tipo, status = 'pending',
         rejected_reason = NULL, zona = _zona, mandos_por_mes = _mandos_por_mes,
         bairro = left(nullif(trim(_bairro), ''), 60), created_at = now(), approved_at = NULL,
         competition_id = NULL, fundador = false, fundador_em = NULL
   WHERE manager_id = auth.uid() AND modalidade = _modalidade AND status = 'rejected'
  RETURNING id INTO _id;

  IF _id IS NULL THEN
    INSERT INTO public.teams (name, short_name, manager_id, registration_type, status,
                              zona, modalidade, mandos_por_mes, bairro)
    VALUES (_time, left(_time, 24), auth.uid(), _tipo, 'pending',
            _zona, _modalidade, _mandos_por_mes, left(nullif(trim(_bairro), ''), 60))
    RETURNING id INTO _id;
  END IF;

  INSERT INTO public.profiles (id, full_name, whatsapp, phone, profile_type)
  VALUES (auth.uid(),
          coalesce((SELECT raw_user_meta_data ->> 'full_name' FROM auth.users WHERE id = auth.uid()), ''),
          _fone, _fone, 'diretor')
  ON CONFLICT (id) DO UPDATE
     SET whatsapp = EXCLUDED.whatsapp,
         phone = EXCLUDED.phone,
         profile_type = coalesce(public.profiles.profile_type, 'diretor');

  RETURN _id;
END;
$$;

DROP FUNCTION IF EXISTS public.v2_meus_times();
CREATE FUNCTION public.v2_meus_times()
RETURNS TABLE (
  team_id uuid,
  nome text,
  escudo text,
  registration_type text,
  ranking_tipo text,
  zona public.zona_enum,
  modalidade public.modalidade_enum,
  status text,
  fundador boolean,
  motivo text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.id, t.name, t.logo_url, t.registration_type, t.ranking_tipo, t.zona, t.modalidade,
         t.status, t.fundador, t.rejected_reason
    FROM public.teams t
   WHERE public.v2_e_diretor(t.id)
   ORDER BY t.created_at;
$$;

-- ---------------------------------------------------------------------------
-- 4. Aprovacao: fundador e quem SE INSCREVEU ate 28/02/2027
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
  IF NOT public.v2_sou_admin() THEN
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

  -- Quem se inscreveu no prazo nao perde o selo porque a Liga demorou para aprovar.
  _fundador := _t.fundador OR _t.created_at < timestamptz '2027-03-01 00:00:00-03';

  UPDATE public.teams
     SET status = 'approved',
         approved_at = now(),
         rejected_reason = NULL,
         competition_id = _competition_id,
         fundador = _fundador,
         fundador_em = CASE WHEN _fundador THEN coalesce(fundador_em, now()) END
   WHERE id = _team_id;

  RETURN 'aprovado';
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Jogo: propor, responder, cancelar, check-in e placar
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_propor_jogo(
  _meu_time uuid,
  _adversario uuid,
  _sou_mandante boolean,
  _quando timestamptz,
  _local text DEFAULT NULL,
  _origem text DEFAULT 'registrado'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _host uuid;
  _visitor uuid;
  _comp uuid;
  _season smallint;
  _id uuid;
BEGIN
  IF NOT public.v2_e_diretor(_meu_time) THEN
    RAISE EXCEPTION 'Só o diretor do time pode marcar jogo.';
  END IF;
  IF _meu_time = _adversario THEN
    RAISE EXCEPTION 'Escolha outro time como adversário.';
  END IF;
  IF _origem NOT IN ('registrado', 'desafio', 'data_livre') THEN
    RAISE EXCEPTION 'Origem do jogo inválida.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.teams WHERE id = _meu_time AND status = 'approved') THEN
    RAISE EXCEPTION 'Seu time ainda não foi aprovado pela Liga.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.teams WHERE id = _adversario AND status = 'approved') THEN
    RAISE EXCEPTION 'Esse adversário não está na Liga.';
  END IF;
  IF (SELECT modalidade FROM public.teams WHERE id = _meu_time)
     IS DISTINCT FROM (SELECT modalidade FROM public.teams WHERE id = _adversario) THEN
    RAISE EXCEPTION 'Os dois times precisam ser da mesma modalidade.';
  END IF;
  IF _quando IS NULL OR _quando < now() - interval '7 days' THEN
    RAISE EXCEPTION 'Informe a data do jogo.';
  END IF;
  IF _quando > now() + interval '1 year' THEN
    RAISE EXCEPTION 'Confira a data: ela está a mais de um ano de hoje.';
  END IF;

  _host := CASE WHEN _sou_mandante THEN _meu_time ELSE _adversario END;
  _visitor := CASE WHEN _sou_mandante THEN _adversario ELSE _meu_time END;

  IF EXISTS (SELECT 1 FROM public.teams WHERE id = _host AND registration_type = 'visitor') THEN
    RAISE EXCEPTION 'O time da casa precisa ter campo ou quadra (mandante ou misto).';
  END IF;

  SELECT competition_id INTO _comp FROM public.teams WHERE id = _host;
  IF _comp IS NULL THEN
    RAISE EXCEPTION 'O time da casa ainda não está numa competição.';
  END IF;
  SELECT season INTO _season FROM public.competitions WHERE id = _comp;

  -- Os limites so existem para jogo que vale ponto. Pre-temporada e livre.
  IF public.v2_vale_ponto(_comp, _quando) THEN
    -- O mesmo confronto vale no maximo 2 vezes no ano, uma em cada campo ou quadra.
    IF EXISTS (
      SELECT 1 FROM public.matches m
       WHERE m.temporada = _season AND m.stage = 'group'
         AND m.host_team_id = _host AND m.visitor_team_id = _visitor
         AND m.status <> 'cancelled'
         AND public.v2_vale_ponto(m.competition_id, m.scheduled_at)
    ) THEN
      RAISE EXCEPTION 'Esse confronto já foi marcado neste campo nesta temporada.';
    END IF;
    -- No maximo 2 jogos por semana para cada time.
    IF public.v2_jogos_na_semana(_meu_time, _quando, true) >= 2 THEN
      RAISE EXCEPTION 'Seu time já tem 2 jogos nessa semana.';
    END IF;
    IF public.v2_jogos_na_semana(_adversario, _quando, false) >= 2 THEN
      RAISE EXCEPTION 'O adversário já tem 2 jogos nessa semana. Escolha outra data.';
    END IF;
  END IF;

  INSERT INTO public.matches (competition_id, host_team_id, visitor_team_id, round, stage, status,
                              scheduled_at, venue, origem, proposto_por, temporada)
  VALUES (_comp, _host, _visitor, 0, 'group', 'proposed',
          _quando, left(nullif(trim(_local), ''), 120), _origem, auth.uid(), _season)
  RETURNING id INTO _id;

  RETURN _id;
END;
$$;

CREATE OR REPLACE FUNCTION public.v2_responder_convite(_match uuid, _aceitar boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match FOR UPDATE;
  IF NOT FOUND OR _m.status <> 'proposed' THEN
    RAISE EXCEPTION 'Esse convite não está mais aberto.';
  END IF;
  IF NOT (public.v2_e_diretor(_m.host_team_id) OR public.v2_e_diretor(_m.visitor_team_id)) THEN
    RAISE EXCEPTION 'Só os diretores dos dois times podem responder.';
  END IF;
  IF _m.proposto_por = auth.uid() AND _aceitar THEN
    RAISE EXCEPTION 'Quem aceita é o outro time.';
  END IF;
  -- O limite de 2 jogos por semana vale para os dois times, nao so para quem convidou.
  IF _aceitar AND public.v2_vale_ponto(_m.competition_id, _m.scheduled_at)
     AND (public.v2_jogos_na_semana(_m.host_team_id, _m.scheduled_at, false, _m.id) >= 2
          OR public.v2_jogos_na_semana(_m.visitor_team_id, _m.scheduled_at, false, _m.id) >= 2) THEN
    RAISE EXCEPTION 'Um dos times já tem 2 jogos nessa semana. Combinem outra data.';
  END IF;

  UPDATE public.matches
     SET status = CASE WHEN _aceitar THEN 'scheduled' ELSE 'cancelled' END,
         aceito_em = CASE WHEN _aceitar THEN now() END
   WHERE id = _match;
END;
$$;

-- Cancelar jogo marcado: um time pede, o outro concorda. Para remarcar, cancela e convida de novo.
CREATE OR REPLACE FUNCTION public.v2_cancelar_jogo(_match uuid, _cancelar boolean)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
  _meu uuid;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match FOR UPDATE;
  IF NOT FOUND OR _m.status <> 'scheduled' THEN
    RAISE EXCEPTION 'Só dá para cancelar jogo marcado e ainda sem check-in.';
  END IF;
  _meu := CASE
            WHEN public.v2_e_diretor(_m.host_team_id) THEN _m.host_team_id
            WHEN public.v2_e_diretor(_m.visitor_team_id) THEN _m.visitor_team_id
          END;
  IF _meu IS NULL THEN
    RAISE EXCEPTION 'Só os diretores dos dois times podem cancelar.';
  END IF;

  IF NOT _cancelar THEN
    UPDATE public.matches SET cancelamento_pedido_por = NULL WHERE id = _match;
    RETURN 'mantido';
  END IF;
  IF _m.cancelamento_pedido_por IS NULL OR _m.cancelamento_pedido_por = _meu THEN
    UPDATE public.matches SET cancelamento_pedido_por = _meu WHERE id = _match;
    RETURN 'pedido';
  END IF;
  UPDATE public.matches SET status = 'cancelled' WHERE id = _match;
  RETURN 'cancelado';
END;
$$;

CREATE OR REPLACE FUNCTION public.v2_checkin(
  _match uuid,
  _foto_url text,
  _lat double precision,
  _lng double precision
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match FOR UPDATE;
  IF NOT FOUND OR _m.status NOT IN ('scheduled', 'live') THEN
    RAISE EXCEPTION 'Check-in só em jogo marcado.';
  END IF;
  IF NOT (public.v2_e_diretor(_m.host_team_id) OR public.v2_e_diretor(_m.visitor_team_id)) THEN
    RAISE EXCEPTION 'Só os diretores dos dois times fazem check-in.';
  END IF;
  IF _m.scheduled_at IS NOT NULL AND now() < _m.scheduled_at - interval '3 hours' THEN
    RAISE EXCEPTION 'O check-in abre 3 horas antes do jogo.';
  END IF;
  -- A foto precisa existir de verdade na pasta deste jogo; link de fora nao serve.
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects o
     WHERE o.bucket_id = 'checkins'
       AND o.name LIKE _match::text || '/%'
       AND right(coalesce(_foto_url, ''), length(o.name) + 10) = '/checkins/' || o.name
  ) THEN
    RAISE EXCEPTION 'A foto do jogo não chegou. Tire de novo e envie.';
  END IF;

  UPDATE public.matches
     SET checkin_foto_url = _foto_url,
         checkin_lat = _lat,
         checkin_lng = _lng,
         checkin_em = now(),
         checkin_por = auth.uid(),
         cancelamento_pedido_por = NULL,
         status = 'live'
   WHERE id = _match;
END;
$$;

-- O mandante lanca o placar e pode corrigir enquanto o visitante nao confirmou (o prazo recomeca).
CREATE OR REPLACE FUNCTION public.v2_lancar_placar(_match uuid, _gols_casa int, _gols_fora int)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match FOR UPDATE;
  IF NOT FOUND OR _m.status NOT IN ('live', 'scheduled', 'awaiting_confirmation') THEN
    RAISE EXCEPTION 'Esse jogo não está esperando placar.';
  END IF;
  IF NOT public.v2_e_diretor(_m.host_team_id) THEN
    RAISE EXCEPTION 'Quem lança o placar é o diretor do time da casa.';
  END IF;
  IF _m.checkin_em IS NULL THEN
    RAISE EXCEPTION 'Faça o check-in antes de lançar o placar.';
  END IF;
  IF _gols_casa IS NULL OR _gols_fora IS NULL
     OR _gols_casa < 0 OR _gols_fora < 0 OR _gols_casa > 50 OR _gols_fora > 50 THEN
    RAISE EXCEPTION 'Placar inválido.';
  END IF;
  IF now() < _m.scheduled_at THEN
    RAISE EXCEPTION 'O placar abre depois do horário do jogo.';
  END IF;

  UPDATE public.matches
     SET host_score = _gols_casa,
         visitor_score = _gols_fora,
         host_filled_at = now(),
         status = 'awaiting_confirmation'
   WHERE id = _match;
END;
$$;

DROP FUNCTION IF EXISTS public.v2_meus_jogos();
CREATE FUNCTION public.v2_meus_jogos()
RETURNS TABLE (
  match_id uuid,
  status text,
  quando timestamptz,
  local text,
  origem text,
  casa_id uuid,
  casa_nome text,
  fora_id uuid,
  fora_nome text,
  gols_casa int,
  gols_fora int,
  checkin_em timestamptz,
  proposto_por_mim boolean,
  sou_casa boolean,
  vale_ponto boolean,
  cancelamento text,
  foto text,
  motivo_disputa text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT m.id, m.status, m.scheduled_at, m.venue, m.origem,
         h.id, h.name, v.id, v.name,
         m.host_score, m.visitor_score, m.checkin_em,
         coalesce(m.proposto_por = auth.uid(), false),
         x.casa,
         public.v2_vale_ponto(m.competition_id, m.scheduled_at),
         CASE
           WHEN m.cancelamento_pedido_por IS NULL THEN NULL
           WHEN m.cancelamento_pedido_por = CASE WHEN x.casa THEN h.id ELSE v.id END THEN 'meu'
           ELSE 'deles'
         END,
         m.checkin_foto_url,
         m.dispute_reason
    FROM public.matches m
    JOIN public.teams h ON h.id = m.host_team_id
    JOIN public.teams v ON v.id = m.visitor_team_id
   CROSS JOIN LATERAL (SELECT public.v2_e_diretor(h.id) AS casa) x
   WHERE m.temporada IS NOT NULL
     AND (x.casa OR public.v2_e_diretor(v.id))
   ORDER BY m.scheduled_at DESC NULLS LAST
   LIMIT 100;
$$;

-- Os dois diretores precisam se falar (campo, arbitragem, horario). O numero so aparece para quem
-- tem convite ou jogo com aquele time, e isso e dito na inscricao e na politica de privacidade.
CREATE OR REPLACE FUNCTION public.v2_contato_adversario(_match uuid)
RETURNS TABLE (time_nome text, diretor text, whatsapp text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.name, split_part(trim(p.full_name), ' ', 1), public.v2_whatsapp(coalesce(p.whatsapp, p.phone))
    FROM public.matches m
    JOIN public.teams t
      ON t.id = CASE
                  WHEN public.v2_e_diretor(m.host_team_id) THEN m.visitor_team_id
                  WHEN public.v2_e_diretor(m.visitor_team_id) THEN m.host_team_id
                END
    JOIN public.profiles p ON p.id = t.manager_id
   WHERE m.id = _match AND m.status <> 'cancelled';
$$;

-- Diretor tira do elenco quem entrou por engano. Os numeros do jogador ficam.
CREATE OR REPLACE FUNCTION public.v2_tirar_do_elenco(_athlete_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _a public.athletes%ROWTYPE;
BEGIN
  SELECT * INTO _a FROM public.athletes WHERE id = _athlete_id FOR UPDATE;
  IF NOT FOUND OR _a.team_id IS NULL OR NOT public.v2_e_diretor(_a.team_id) THEN
    RAISE EXCEPTION 'Só o diretor do time mexe no elenco.';
  END IF;
  DELETE FROM public.team_members WHERE team_id = _a.team_id AND user_id = _a.user_id AND role = 'player';
  UPDATE public.athletes SET team_id = NULL WHERE id = _athlete_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Ranking: so jogo da 1a fase
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_ranking(
  _zona public.zona_enum,
  _temporada smallint,
  _modalidade public.modalidade_enum DEFAULT 'campo'
)
RETURNS TABLE (
  team_id uuid,
  nome text,
  escudo text,
  slug text,
  ranking_tipo text,
  fundador boolean,
  jogos int,
  vitorias int,
  empates int,
  derrotas int,
  gols_pro int,
  gols_contra int,
  saldo int,
  wo int,
  pontos int,
  aproveitamento numeric,
  fair_play numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH validos AS (
    SELECT m.*
      FROM public.matches m
     WHERE m.temporada = _temporada
       AND m.stage = 'group'
       AND public.v2_vale_ponto(m.competition_id, m.scheduled_at)
       AND (
         (m.status IN ('confirmed', 'closed') AND m.checkin_em IS NOT NULL)
         OR m.status IN ('wo_host', 'wo_visitor')
       )
  ),
  linhas AS (
    SELECT host_team_id AS team_id,
           CASE status WHEN 'wo_visitor' THEN 3 WHEN 'wo_host' THEN 0 ELSE host_score END AS gp,
           CASE status WHEN 'wo_visitor' THEN 0 WHEN 'wo_host' THEN 3 ELSE visitor_score END AS gc,
           (status = 'wo_host') AS faltou
      FROM validos
    UNION ALL
    SELECT visitor_team_id,
           CASE status WHEN 'wo_host' THEN 3 WHEN 'wo_visitor' THEN 0 ELSE visitor_score END,
           CASE status WHEN 'wo_host' THEN 0 WHEN 'wo_visitor' THEN 3 ELSE host_score END,
           (status = 'wo_visitor')
      FROM validos
  ),
  soma AS (
    SELECT team_id,
           count(*)::int AS jogos,
           count(*) FILTER (WHERE gp > gc)::int AS v,
           count(*) FILTER (WHERE gp = gc)::int AS e,
           count(*) FILTER (WHERE gp < gc)::int AS d,
           coalesce(sum(gp), 0)::int AS gp,
           coalesce(sum(gc), 0)::int AS gc,
           count(*) FILTER (WHERE faltou)::int AS wo
      FROM linhas
     GROUP BY team_id
  ),
  reputacao AS (
    SELECT rated_team_id AS team_id,
           avg((pontualidade + fair_play + campo + respeito) / 4.0) AS nota
      FROM public.team_ratings
     GROUP BY rated_team_id
  )
  SELECT t.id,
         t.name,
         t.logo_url,
         t.slug,
         t.ranking_tipo,
         t.fundador,
         coalesce(s.jogos, 0),
         coalesce(s.v, 0),
         coalesce(s.e, 0),
         coalesce(s.d, 0),
         coalesce(s.gp, 0),
         coalesce(s.gc, 0),
         coalesce(s.gp, 0) - coalesce(s.gc, 0),
         coalesce(s.wo, 0),
         (3 * coalesce(s.v, 0) + coalesce(s.e, 0) - coalesce(s.wo, 0))::int,
         CASE WHEN coalesce(s.jogos, 0) = 0 THEN 0
              ELSE round(100.0 * (3 * s.v + s.e) / (3 * s.jogos), 1) END,
         round(coalesce(r.nota, 0)::numeric, 2)
    FROM public.teams t
    LEFT JOIN soma s ON s.team_id = t.id
    LEFT JOIN reputacao r ON r.team_id = t.id
   WHERE t.zona = _zona
     AND t.modalidade = _modalidade
     AND t.status = 'approved'
     AND t.serie = 'A';
$$;

-- ---------------------------------------------------------------------------
-- 7. Painel da organizacao (so admin)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_admin_times()
RETURNS TABLE (
  team_id uuid,
  nome text,
  modalidade public.modalidade_enum,
  zona public.zona_enum,
  bairro text,
  registration_type text,
  ranking_tipo text,
  status text,
  motivo text,
  fundador boolean,
  inscrito_em timestamptz,
  aprovado_em timestamptz,
  diretor text,
  email text,
  whatsapp text,
  jogadores int,
  jogos int,
  wo int
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.v2_sou_admin() THEN
    RAISE EXCEPTION 'Área só da organização.';
  END IF;
  RETURN QUERY
    SELECT t.id, t.name, t.modalidade, t.zona, t.bairro, t.registration_type, t.ranking_tipo,
           t.status, t.rejected_reason, t.fundador, t.created_at, t.approved_at,
           p.full_name, u.email::text, public.v2_whatsapp(coalesce(p.whatsapp, p.phone)),
           (SELECT count(*) FROM public.athletes a WHERE a.team_id = t.id)::int,
           (SELECT count(*) FROM public.matches m
             WHERE t.id IN (m.host_team_id, m.visitor_team_id) AND m.temporada IS NOT NULL
               AND m.status IN ('confirmed', 'closed', 'wo_host', 'wo_visitor'))::int,
           (SELECT count(*) FROM public.matches m
             WHERE m.temporada IS NOT NULL
               AND ((m.host_team_id = t.id AND m.status = 'wo_host')
                    OR (m.visitor_team_id = t.id AND m.status = 'wo_visitor')))::int
      FROM public.teams t
      LEFT JOIN public.profiles p ON p.id = t.manager_id
      LEFT JOIN auth.users u ON u.id = t.manager_id
     ORDER BY t.created_at DESC;
END;
$$;

-- Aprova colocando o time na competicao mais nova do setor e da modalidade dele.
CREATE OR REPLACE FUNCTION public.v2_admin_aprovar_time(_team_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _t public.teams%ROWTYPE;
  _comp uuid;
BEGIN
  IF NOT public.v2_sou_admin() THEN
    RAISE EXCEPTION 'Só a organização aprova times.';
  END IF;
  SELECT * INTO _t FROM public.teams WHERE id = _team_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Time não encontrado.';
  END IF;
  IF _t.status = 'approved' THEN
    RAISE EXCEPTION 'Esse time já está aprovado.';
  END IF;
  SELECT c.id INTO _comp
    FROM public.competitions c
   WHERE c.zona = _t.zona AND c.modalidade = _t.modalidade
   ORDER BY c.season DESC, c.created_at DESC
   LIMIT 1;
  IF _comp IS NULL THEN
    RAISE EXCEPTION 'Não existe competição criada para esse setor e modalidade.';
  END IF;
  PERFORM public.v2_aprovar_time(_team_id, _comp);
  PERFORM public.v2_registrar_acao('aprovar_time', 'team', _team_id,
                                   jsonb_build_object('nome', _t.name, 'status_antes', _t.status));
END;
$$;

-- Recusa uma inscricao ou tira da Liga um time ja aprovado. Convites e jogos marcados caem.
CREATE OR REPLACE FUNCTION public.v2_admin_recusar_time(_team_id uuid, _motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _t public.teams%ROWTYPE;
BEGIN
  IF NOT public.v2_sou_admin() THEN
    RAISE EXCEPTION 'Só a organização recusa times.';
  END IF;
  IF coalesce(trim(_motivo), '') = '' THEN
    RAISE EXCEPTION 'Escreva o motivo. O diretor lê esse texto no painel dele.';
  END IF;
  SELECT * INTO _t FROM public.teams WHERE id = _team_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Time não encontrado.';
  END IF;
  UPDATE public.teams SET status = 'rejected', rejected_reason = left(trim(_motivo), 300) WHERE id = _team_id;
  UPDATE public.matches
     SET status = 'cancelled'
   WHERE _team_id IN (host_team_id, visitor_team_id) AND status IN ('proposed', 'scheduled');
  PERFORM public.v2_registrar_acao('recusar_time', 'team', _team_id,
    jsonb_build_object('nome', _t.name, 'status_antes', _t.status, 'motivo', left(trim(_motivo), 300)));
END;
$$;

-- Jogos em aberto (convites, marcados, sem placar, esperando confirmacao, em disputa) e os
-- encerrados dos ultimos 14 dias, para a Liga poder corrigir um erro.
CREATE OR REPLACE FUNCTION public.v2_admin_jogos()
RETURNS TABLE (
  match_id uuid,
  status text,
  quando timestamptz,
  local text,
  modalidade public.modalidade_enum,
  vale_ponto boolean,
  casa_nome text,
  casa_whatsapp text,
  fora_nome text,
  fora_whatsapp text,
  gols_casa int,
  gols_fora int,
  checkin_em timestamptz,
  foto text,
  lat double precision,
  lng double precision,
  placar_em timestamptz,
  contestado_em timestamptz,
  motivo text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.v2_sou_admin() THEN
    RAISE EXCEPTION 'Área só da organização.';
  END IF;
  RETURN QUERY
    SELECT m.id, m.status, m.scheduled_at, m.venue, h.modalidade,
           public.v2_vale_ponto(m.competition_id, m.scheduled_at),
           h.name, public.v2_whatsapp(coalesce(ph.whatsapp, ph.phone)),
           v.name, public.v2_whatsapp(coalesce(pv.whatsapp, pv.phone)),
           m.host_score, m.visitor_score, m.checkin_em, m.checkin_foto_url, m.checkin_lat, m.checkin_lng,
           m.host_filled_at, m.disputed_at, m.dispute_reason
      FROM public.matches m
      JOIN public.teams h ON h.id = m.host_team_id
      JOIN public.teams v ON v.id = m.visitor_team_id
      LEFT JOIN public.profiles ph ON ph.id = h.manager_id
      LEFT JOIN public.profiles pv ON pv.id = v.manager_id
     WHERE m.temporada IS NOT NULL
       AND (m.status IN ('proposed', 'scheduled', 'live', 'awaiting_confirmation', 'disputed')
            OR (m.status IN ('confirmed', 'closed', 'wo_host', 'wo_visitor')
                AND m.scheduled_at > now() - interval '14 days'))
     ORDER BY m.scheduled_at;
END;
$$;

-- Decisao da Liga sobre um jogo: placar, W.O. de um dos lados ou cancelamento.
CREATE OR REPLACE FUNCTION public.v2_admin_decidir_jogo(
  _match uuid,
  _decisao text,
  _gols_casa int,
  _gols_fora int
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
BEGIN
  IF NOT public.v2_sou_admin() THEN
    RAISE EXCEPTION 'Só a organização decide o jogo.';
  END IF;
  SELECT * INTO _m FROM public.matches WHERE id = _match FOR UPDATE;
  IF NOT FOUND OR _m.status = 'cancelled' THEN
    RAISE EXCEPTION 'Esse jogo não existe mais.';
  END IF;

  IF _decisao = 'cancelar' THEN
    UPDATE public.matches SET status = 'cancelled' WHERE id = _match;
  ELSIF _m.status = 'proposed' THEN
    RAISE EXCEPTION 'O outro time ainda não aceitou esse jogo.';
  ELSIF _decisao IN ('wo_casa', 'wo_fora') THEN
    UPDATE public.matches
       SET status = CASE _decisao WHEN 'wo_casa' THEN 'wo_host' ELSE 'wo_visitor' END,
           host_score = CASE _decisao WHEN 'wo_casa' THEN 0 ELSE 3 END,
           visitor_score = CASE _decisao WHEN 'wo_casa' THEN 3 ELSE 0 END,
           visitor_confirmed_at = now()
     WHERE id = _match;
  ELSIF _decisao = 'placar' THEN
    IF _gols_casa IS NULL OR _gols_fora IS NULL
       OR _gols_casa NOT BETWEEN 0 AND 50 OR _gols_fora NOT BETWEEN 0 AND 50 THEN
      RAISE EXCEPTION 'Informe o placar que vale.';
    END IF;
    -- Sem foto de check-in, a palavra da Liga valida o jogo; fica registrado quem validou.
    UPDATE public.matches
       SET status = 'confirmed', host_score = _gols_casa, visitor_score = _gols_fora,
           host_filled_at = coalesce(host_filled_at, now()), visitor_confirmed_at = now(),
           checkin_em = coalesce(checkin_em, now()), checkin_por = coalesce(checkin_por, auth.uid())
     WHERE id = _match;
  ELSE
    RAISE EXCEPTION 'Decisão inválida.';
  END IF;

  PERFORM public.v2_registrar_acao('decidir_jogo', 'match', _match,
    jsonb_build_object('decisao', _decisao, 'status_antes', _m.status,
                       'placar_antes', concat_ws(' x ', _m.host_score, _m.visitor_score),
                       'placar', concat_ws(' x ', _gols_casa, _gols_fora),
                       'contestacao', _m.dispute_reason));
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Placar sem resposta em 48 h: confere de hora em hora, no proprio banco
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  PERFORM cron.schedule('v2-autoconfirmar-placares', '7 * * * *', 'SELECT public.v2_autoconfirmar_placares()');
EXCEPTION WHEN undefined_table OR invalid_schema_name OR undefined_function THEN
  NULL;
END $$;

-- ---------------------------------------------------------------------------
-- 9. Permissoes: fechado por padrao, aberto so para quem precisa
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  f text;
BEGIN
  -- Uso interno das outras funcoes: ninguem chama pela API.
  FOREACH f IN ARRAY ARRAY[
    'v2_whatsapp(text)', 'v2_vale_ponto(uuid, timestamptz)',
    'v2_jogos_na_semana(uuid, timestamptz, boolean, uuid)', 'v2_registrar_acao(text, text, uuid, jsonb)'
  ] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM anon, authenticated, PUBLIC', f);
  END LOOP;

  -- So com login; cada funcao confere o resto (diretor daquele time, admin...).
  FOREACH f IN ARRAY ARRAY[
    'v2_sou_admin()', 'v2_minha_conta()', 'v2_definir_conta(text, text, text)',
    'v2_inscrever_time(text, public.zona_enum, public.modalidade_enum, smallint, text, text)',
    'v2_meus_times()', 'v2_meus_jogos()', 'v2_aprovar_time(uuid, uuid)',
    'v2_propor_jogo(uuid, uuid, boolean, timestamptz, text, text)', 'v2_responder_convite(uuid, boolean)',
    'v2_cancelar_jogo(uuid, boolean)', 'v2_checkin(uuid, text, double precision, double precision)',
    'v2_lancar_placar(uuid, int, int)', 'v2_contato_adversario(uuid)', 'v2_tirar_do_elenco(uuid)',
    'v2_admin_times()', 'v2_admin_aprovar_time(uuid)', 'v2_admin_recusar_time(uuid, text)',
    'v2_admin_jogos()', 'v2_admin_decidir_jogo(uuid, text, int, int)'
  ] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM anon, PUBLIC', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $$;

-- Funcoes do app antigo que nao precisam ficar abertas sem login.
REVOKE EXECUTE ON FUNCTION public.competition_approved_count(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM anon, authenticated, PUBLIC;
