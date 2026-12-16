-- Liga Metrópole SP v2 — temporada o ano todo, 5 setores, 3 modalidades, 3 tipos de time.
--
-- Migração quase toda ADITIVA: não apaga dados, não renomeia colunas e não muda
-- o significado de nada que o app atual usa. A única troca é de regra: "um time
-- por diretor" vira "um time por diretor em cada modalidade" (seção 2). Rodar
-- DEPOIS de fazer a cópia de segurança do banco.
--
-- Regras que este arquivo implementa (plano "Liga Metrópole SP — Plano 2027"):
--   * modalidades: campo (futebol de 11), fut 7 (society) e salão (futsal);
--     um time só joga contra times da mesma modalidade;
--   * todo jogo entre dois times da Liga vale ponto, inclusive entre setores;
--   * cada time pontua no ranking do próprio setor (zona), modalidade e tipo;
--   * tipos pela resposta "quantas vezes por mês o time tem o campo ou a quadra":
--     4 = mandante (host), 1 a 3 = misto (mixed), 0 = visitante (visitor);
--     misto joga no ranking de mandantes (recomendação do plano, ainda em aberto);
--   * ranking por pontos (3/1/0, W.O. = derrota por 3x0 e -1 ponto);
--   * jogo só vale com check-in e placar confirmado;
--   * o mesmo confronto vale no máximo 2 vezes no ano, uma em cada campo ou quadra;
--   * no máximo 2 jogos por semana por time;
--   * Times Fundadores: 30 vagas por ranking em cada setor e modalidade.

-- ---------------------------------------------------------------------------
-- 1. Setor Guarulhos
-- ---------------------------------------------------------------------------
ALTER TYPE public.zona_enum ADD VALUE IF NOT EXISTS 'guarulhos';

-- ---------------------------------------------------------------------------
-- 2. Times: modalidade, tipo misto, setor, mando e fundador
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  CREATE TYPE public.modalidade_enum AS ENUM ('campo', 'fut7', 'salao');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Tudo o que já existe é futebol de campo.
ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS modalidade public.modalidade_enum NOT NULL DEFAULT 'campo';
ALTER TABLE public.competitions
  ADD COLUMN IF NOT EXISTS modalidade public.modalidade_enum NOT NULL DEFAULT 'campo';

-- Um time por diretor em cada modalidade (antes: um time por diretor).
DROP INDEX IF EXISTS public.idx_teams_one_per_manager;
CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_one_per_manager_modalidade
  ON public.teams (manager_id, modalidade);

ALTER TABLE public.teams DROP CONSTRAINT IF EXISTS teams_registration_type_check;
ALTER TABLE public.teams
  ADD CONSTRAINT teams_registration_type_check
  CHECK (registration_type IN ('host', 'mixed', 'visitor'));

-- mandos_por_mes: quantas vezes por mês o time tem o campo ou a quadra (0 a 4).
ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS zona public.zona_enum,
  ADD COLUMN IF NOT EXISTS mandos_por_mes smallint
    CHECK (mandos_por_mes BETWEEN 0 AND 4),
  ADD COLUMN IF NOT EXISTS fundador boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS fundador_em timestamptz;

-- Ranking em que o time pontua. Misto vai para mandantes (caminho 1).
-- Se a regra mudar, basta recriar esta coluna.
ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS ranking_tipo text
  GENERATED ALWAYS AS (
    CASE WHEN registration_type = 'visitor' THEN 'visitantes' ELSE 'mandantes' END
  ) STORED;

-- Times antigos herdam o setor da competição em que estão.
UPDATE public.teams t
   SET zona = c.zona
  FROM public.competitions c
 WHERE t.competition_id = c.id
   AND t.zona IS NULL
   AND c.zona IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_teams_zona_ranking ON public.teams (zona, modalidade, ranking_tipo, status);

-- ---------------------------------------------------------------------------
-- 3. Jogos: origem, proposta, check-in e temporada
-- ---------------------------------------------------------------------------
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS origem text
    CHECK (origem IN ('registrado', 'desafio', 'data_livre', 'central', 'chaveamento')),
  ADD COLUMN IF NOT EXISTS proposto_por uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS aceito_em timestamptz,
  ADD COLUMN IF NOT EXISTS checkin_foto_url text,
  ADD COLUMN IF NOT EXISTS checkin_lat double precision,
  ADD COLUMN IF NOT EXISTS checkin_lng double precision,
  ADD COLUMN IF NOT EXISTS checkin_em timestamptz,
  ADD COLUMN IF NOT EXISTS checkin_por uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS temporada smallint;

-- Novo estado 'proposed' (convite ainda não aceito). Os demais continuam.
ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_status_check;
ALTER TABLE public.matches
  ADD CONSTRAINT matches_status_check
  CHECK (status = ANY (ARRAY[
    'proposed'::text,
    'scheduled'::text,
    'live'::text,
    'pending_confirm'::text,
    'awaiting_confirmation'::text,
    'confirmed'::text,
    'closed'::text,
    'wo'::text,
    'wo_host'::text,
    'wo_visitor'::text,
    'disputed'::text,
    'cancelled'::text
  ]));

CREATE INDEX IF NOT EXISTS idx_matches_temporada_host ON public.matches (temporada, host_team_id);
CREATE INDEX IF NOT EXISTS idx_matches_temporada_visitor ON public.matches (temporada, visitor_team_id);

-- ---------------------------------------------------------------------------
-- 4. Data livre: o mandante ou o misto publica um horário vago do campo ou da quadra
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.open_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  venue_id uuid REFERENCES public.venues (id) ON DELETE SET NULL,
  local text,
  starts_at timestamptz NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'requested', 'booked', 'cancelled')),
  requested_by_team_id uuid REFERENCES public.teams (id) ON DELETE SET NULL,
  match_id uuid REFERENCES public.matches (id) ON DELETE SET NULL,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_open_slots_status_data ON public.open_slots (status, starts_at);

ALTER TABLE public.open_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "open_slots leitura" ON public.open_slots;
CREATE POLICY "open_slots leitura"
  ON public.open_slots FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "open_slots diretor cria" ON public.open_slots;
CREATE POLICY "open_slots diretor cria"
  ON public.open_slots FOR INSERT TO authenticated
  WITH CHECK (
    public.is_team_director(auth.uid(), team_id)
    OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_id AND t.manager_id = auth.uid())
  );

DROP POLICY IF EXISTS "open_slots diretor altera" ON public.open_slots;
CREATE POLICY "open_slots diretor altera"
  ON public.open_slots FOR UPDATE TO authenticated
  USING (
    public.is_team_director(auth.uid(), team_id)
    OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_id AND t.manager_id = auth.uid())
  );

DROP POLICY IF EXISTS "open_slots admin" ON public.open_slots;
CREATE POLICY "open_slots admin"
  ON public.open_slots FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- 5. Avaliação mútua depois do jogo (reputação pública)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES public.matches (id) ON DELETE CASCADE,
  rater_team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  rated_team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  pontualidade smallint NOT NULL CHECK (pontualidade BETWEEN 1 AND 5),
  fair_play smallint NOT NULL CHECK (fair_play BETWEEN 1 AND 5),
  campo smallint NOT NULL CHECK (campo BETWEEN 1 AND 5),
  respeito smallint NOT NULL CHECK (respeito BETWEEN 1 AND 5),
  comentario text,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_id, rater_team_id),
  CHECK (rater_team_id <> rated_team_id)
);

ALTER TABLE public.team_ratings ENABLE ROW LEVEL SECURITY;

-- Leitura e escrita só pelas funções abaixo (SECURITY DEFINER); admin vê tudo.
DROP POLICY IF EXISTS "team_ratings admin" ON public.team_ratings;
CREATE POLICY "team_ratings admin"
  ON public.team_ratings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- 6. Fotos de check-in
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('checkins', 'checkins', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "checkins leitura publica" ON storage.objects;
CREATE POLICY "checkins leitura publica"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'checkins');

DROP POLICY IF EXISTS "checkins upload logado" ON storage.objects;
CREATE POLICY "checkins upload logado"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'checkins' AND owner = auth.uid());

-- ---------------------------------------------------------------------------
-- 7. Funções do app v2
-- ---------------------------------------------------------------------------

-- Quem pode agir por um time: diretor aceito ou o responsável legado.
CREATE OR REPLACE FUNCTION public.v2_e_diretor(_team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    public.is_team_director(auth.uid(), _team_id)
    OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = _team_id AND t.manager_id = auth.uid())
  );
$$;

-- Times que o usuário logado dirige.
CREATE OR REPLACE FUNCTION public.v2_meus_times()
RETURNS TABLE (
  team_id uuid,
  nome text,
  escudo text,
  registration_type text,
  ranking_tipo text,
  zona public.zona_enum,
  modalidade public.modalidade_enum,
  status text,
  fundador boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.id, t.name, t.logo_url, t.registration_type, t.ranking_tipo, t.zona, t.modalidade,
         t.status, t.fundador
    FROM public.teams t
   WHERE public.v2_e_diretor(t.id)
   ORDER BY t.created_at;
$$;

-- Inscrição de time no v2. Entra como 'pending' e a organização aprova.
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
  IF _zona IS NULL OR _zona::text = 'centro' THEN
    RAISE EXCEPTION 'Escolha um dos 5 setores: norte, sul, leste, oeste ou guarulhos.';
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

-- Aprovação pela organização: marca fundador enquanto houver vaga e manda para a
-- fila quando o ranking do setor estiver cheio (teto de 60 na Série A). Cada
-- ranking = setor + modalidade + tipo.
CREATE OR REPLACE FUNCTION public.v2_aprovar_time(_team_id uuid, _competition_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _t public.teams%ROWTYPE;
  _c public.competitions%ROWTYPE;
  _no_ranking int;
  _fundadores int;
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

  SELECT count(*) INTO _no_ranking
    FROM public.teams
   WHERE zona = _t.zona AND modalidade = _t.modalidade AND ranking_tipo = _t.ranking_tipo
     AND status = 'approved' AND serie = 'A' AND id <> _team_id;

  IF _no_ranking >= 60 THEN
    UPDATE public.teams SET status = 'waitlist', competition_id = _competition_id WHERE id = _team_id;
    RETURN 'fila';
  END IF;

  SELECT count(*) INTO _fundadores
    FROM public.teams
   WHERE zona = _t.zona AND modalidade = _t.modalidade AND ranking_tipo = _t.ranking_tipo
     AND fundador;

  UPDATE public.teams
     SET status = 'approved',
         approved_at = now(),
         competition_id = _competition_id,
         fundador = (now() < timestamptz '2027-03-01 00:00:00-03' AND _fundadores < 30),
         fundador_em = CASE
                         WHEN now() < timestamptz '2027-03-01 00:00:00-03' AND _fundadores < 30 THEN now()
                       END
   WHERE id = _team_id;

  RETURN 'aprovado';
END;
$$;

-- Marcar um jogo: registrar um jogo que já vai acontecer, desafiar ou pedir uma data livre.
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

  -- O mesmo confronto vale no máximo 2 vezes no ano, uma em cada campo ou quadra.
  IF EXISTS (
    SELECT 1 FROM public.matches
     WHERE temporada = _season AND stage = 'group'
       AND host_team_id = _host AND visitor_team_id = _visitor
       AND status <> 'cancelled'
  ) THEN
    RAISE EXCEPTION 'Esse confronto já foi marcado neste campo nesta temporada.';
  END IF;

  -- No máximo 2 jogos por semana para cada time.
  IF (
    SELECT count(*) FROM public.matches
     WHERE temporada = _season AND stage = 'group' AND status <> 'cancelled'
       AND date_trunc('week', scheduled_at) = date_trunc('week', _quando)
       AND (_meu_time IN (host_team_id, visitor_team_id))
  ) >= 2 THEN
    RAISE EXCEPTION 'Seu time já tem 2 jogos nessa semana.';
  END IF;

  INSERT INTO public.matches (competition_id, host_team_id, visitor_team_id, round, stage, status,
                              scheduled_at, venue, origem, proposto_por, temporada)
  VALUES (_comp, _host, _visitor, 0, 'group', 'proposed',
          _quando, nullif(trim(_local), ''), _origem, auth.uid(), _season)
  RETURNING id INTO _id;

  RETURN _id;
END;
$$;

-- O outro time aceita ou recusa o convite.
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

  UPDATE public.matches
     SET status = CASE WHEN _aceitar THEN 'scheduled' ELSE 'cancelled' END,
         aceito_em = CASE WHEN _aceitar THEN now() END
   WHERE id = _match;
END;
$$;

-- Check-in: um dos dois diretores tira a foto do jogo no campo.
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
  IF coalesce(_foto_url, '') = '' THEN
    RAISE EXCEPTION 'A foto do jogo é obrigatória.';
  END IF;
  IF _m.scheduled_at IS NOT NULL AND now() < _m.scheduled_at - interval '3 hours' THEN
    RAISE EXCEPTION 'O check-in abre 3 horas antes do jogo.';
  END IF;

  UPDATE public.matches
     SET checkin_foto_url = _foto_url,
         checkin_lat = _lat,
         checkin_lng = _lng,
         checkin_em = now(),
         checkin_por = auth.uid(),
         status = 'live'
   WHERE id = _match;
END;
$$;

-- O mandante lança o placar; o visitante tem 48 h para confirmar ou contestar.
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
  IF NOT FOUND OR _m.status NOT IN ('live', 'scheduled') THEN
    RAISE EXCEPTION 'Esse jogo não está esperando placar.';
  END IF;
  IF NOT public.v2_e_diretor(_m.host_team_id) THEN
    RAISE EXCEPTION 'Quem lança o placar é o diretor do time da casa.';
  END IF;
  IF _m.checkin_em IS NULL THEN
    RAISE EXCEPTION 'Faça o check-in antes de lançar o placar.';
  END IF;
  IF _gols_casa < 0 OR _gols_fora < 0 OR _gols_casa > 50 OR _gols_fora > 50 THEN
    RAISE EXCEPTION 'Placar inválido.';
  END IF;

  UPDATE public.matches
     SET host_score = _gols_casa,
         visitor_score = _gols_fora,
         host_filled_at = now(),
         status = 'awaiting_confirmation'
   WHERE id = _match;
END;
$$;

CREATE OR REPLACE FUNCTION public.v2_confirmar_placar(_match uuid, _confirmar boolean, _motivo text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match FOR UPDATE;
  IF NOT FOUND OR _m.status <> 'awaiting_confirmation' THEN
    RAISE EXCEPTION 'Esse placar não está esperando confirmação.';
  END IF;
  IF NOT public.v2_e_diretor(_m.visitor_team_id) THEN
    RAISE EXCEPTION 'Quem confirma o placar é o diretor do time visitante.';
  END IF;

  IF _confirmar THEN
    UPDATE public.matches
       SET status = 'confirmed', visitor_confirmed_at = now()
     WHERE id = _match;
  ELSE
    IF coalesce(trim(_motivo), '') = '' THEN
      RAISE EXCEPTION 'Diga o que está errado no placar.';
    END IF;
    UPDATE public.matches
       SET status = 'disputed', disputed_at = now(), disputed_by = auth.uid(),
           dispute_reason = trim(_motivo)
     WHERE id = _match;
  END IF;
END;
$$;

-- Sem resposta do visitante em 48 h, o placar se confirma sozinho. Rodar a cada hora.
CREATE OR REPLACE FUNCTION public.v2_autoconfirmar_placares()
RETURNS int
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH feitos AS (
    UPDATE public.matches
       SET status = 'confirmed', visitor_confirmed_at = now()
     WHERE status = 'awaiting_confirmation'
       AND temporada IS NOT NULL
       AND host_filled_at < now() - interval '48 hours'
    RETURNING 1
  )
  SELECT count(*)::int FROM feitos;
$$;

-- Avaliação depois do jogo confirmado.
CREATE OR REPLACE FUNCTION public.v2_avaliar_adversario(
  _match uuid,
  _meu_time uuid,
  _pontualidade smallint,
  _fair_play smallint,
  _campo smallint,
  _respeito smallint,
  _comentario text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _m public.matches%ROWTYPE;
  _outro uuid;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match;
  IF NOT FOUND OR _m.status NOT IN ('confirmed', 'closed') THEN
    RAISE EXCEPTION 'A avaliação abre depois do placar confirmado.';
  END IF;
  IF _meu_time NOT IN (_m.host_team_id, _m.visitor_team_id) OR NOT public.v2_e_diretor(_meu_time) THEN
    RAISE EXCEPTION 'Só os diretores dos times do jogo avaliam.';
  END IF;
  _outro := CASE WHEN _meu_time = _m.host_team_id THEN _m.visitor_team_id ELSE _m.host_team_id END;

  INSERT INTO public.team_ratings (match_id, rater_team_id, rated_team_id,
                                   pontualidade, fair_play, campo, respeito, comentario)
  VALUES (_match, _meu_time, _outro, _pontualidade, _fair_play, _campo, _respeito,
          nullif(trim(_comentario), ''))
  ON CONFLICT (match_id, rater_team_id) DO UPDATE
     SET pontualidade = EXCLUDED.pontualidade,
         fair_play = EXCLUDED.fair_play,
         campo = EXCLUDED.campo,
         respeito = EXCLUDED.respeito,
         comentario = EXCLUDED.comentario;
END;
$$;

-- Ranking de um setor numa temporada e modalidade. Público (site). Só jogos da 1ª
-- fase com check-in e placar confirmado; W.O. = derrota por 3x0 e -1 ponto para quem faltou.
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

-- Contador público de vagas de fundador por setor e ranking, numa modalidade.
CREATE OR REPLACE FUNCTION public.v2_vagas_fundador(_modalidade public.modalidade_enum DEFAULT 'campo')
RETURNS TABLE (zona text, ranking_tipo text, fundadores int, vagas int)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT z.zona,
         r.tipo,
         count(t.id)::int,
         greatest(30 - count(t.id), 0)::int
    FROM (VALUES ('norte'), ('sul'), ('leste'), ('oeste'), ('guarulhos')) AS z (zona)
   CROSS JOIN (VALUES ('mandantes'), ('visitantes')) AS r (tipo)
    LEFT JOIN public.teams t
      ON t.zona::text = z.zona AND t.ranking_tipo = r.tipo AND t.modalidade = _modalidade
     AND t.fundador
   GROUP BY z.zona, r.tipo;
$$;

-- Lista pública de times aprovados de um setor numa modalidade (para escolher adversário).
CREATE OR REPLACE FUNCTION public.v2_times_do_setor(
  _zona public.zona_enum,
  _modalidade public.modalidade_enum DEFAULT 'campo'
)
RETURNS TABLE (team_id uuid, nome text, escudo text, ranking_tipo text, registration_type text, bairro text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.id, t.name, t.logo_url, t.ranking_tipo, t.registration_type, t.bairro
    FROM public.teams t
   WHERE t.zona = _zona AND t.modalidade = _modalidade AND t.status = 'approved'
   ORDER BY t.name;
$$;

-- Jogos do time do usuário logado (painel do diretor).
CREATE OR REPLACE FUNCTION public.v2_meus_jogos()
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
  sou_casa boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT m.id, m.status, m.scheduled_at, m.venue, m.origem,
         h.id, h.name, v.id, v.name,
         m.host_score, m.visitor_score, m.checkin_em,
         (m.proposto_por = auth.uid()),
         public.v2_e_diretor(h.id)
    FROM public.matches m
    JOIN public.teams h ON h.id = m.host_team_id
    JOIN public.teams v ON v.id = m.visitor_team_id
   WHERE m.temporada IS NOT NULL
     AND (public.v2_e_diretor(h.id) OR public.v2_e_diretor(v.id))
   ORDER BY m.scheduled_at DESC NULLS LAST
   LIMIT 100;
$$;

-- Permissões: tudo fechado por padrão, abrindo só o necessário.
REVOKE EXECUTE ON FUNCTION public.v2_e_diretor(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_meus_times() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_inscrever_time(text, public.zona_enum, public.modalidade_enum, smallint, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_aprovar_time(uuid, uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_propor_jogo(uuid, uuid, boolean, timestamptz, text, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_responder_convite(uuid, boolean) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_checkin(uuid, text, double precision, double precision) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_lancar_placar(uuid, int, int) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_confirmar_placar(uuid, boolean, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_autoconfirmar_placares() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_avaliar_adversario(uuid, uuid, smallint, smallint, smallint, smallint, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.v2_meus_jogos() FROM anon, PUBLIC;

GRANT EXECUTE ON FUNCTION public.v2_e_diretor(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_meus_times() TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_inscrever_time(text, public.zona_enum, public.modalidade_enum, smallint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_aprovar_time(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_propor_jogo(uuid, uuid, boolean, timestamptz, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_responder_convite(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_checkin(uuid, text, double precision, double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_lancar_placar(uuid, int, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_confirmar_placar(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_autoconfirmar_placares() TO service_role;
GRANT EXECUTE ON FUNCTION public.v2_avaliar_adversario(uuid, uuid, smallint, smallint, smallint, smallint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.v2_meus_jogos() TO authenticated;

-- Públicas: ranking, vagas de fundador e lista de times do setor.
GRANT EXECUTE ON FUNCTION public.v2_ranking(public.zona_enum, smallint, public.modalidade_enum) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.v2_vagas_fundador(public.modalidade_enum) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.v2_times_do_setor(public.zona_enum, public.modalidade_enum) TO anon, authenticated;
