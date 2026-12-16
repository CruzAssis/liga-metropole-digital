-- Liga Metrópole SP v2 — área do jogador, área do torcedor e tipo de conta.
--
-- Tipo de conta: profiles.profile_type = 'diretor' | 'jogador' | 'torcedor' (escolhido na criação
-- da conta; quem entra pelo Google escolhe no primeiro acesso). Uma conta pode ser jogador e
-- também seguir times; o tipo só decide a tela inicial.
--
-- Jogador: entra no elenco pelo código de convite do time, confirma presença nos jogos (convocação),
-- vê os próprios números e vota no craque do jogo.
-- Torcedor: segue vários times, recebe avisos no app (próximos jogos e resultados) e vota no craque.
-- Craque do jogo: um voto por conta por jogo (supporter_votes), aberto por 48 h depois do placar
-- confirmado.

-- ---------------------------------------------------------------------------
-- 1. Tabelas novas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_follows (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, team_id)
);
ALTER TABLE public.team_follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "team_follows self" ON public.team_follows;
CREATE POLICY "team_follows self" ON public.team_follows FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
REVOKE ALL ON public.team_follows FROM anon;

CREATE TABLE IF NOT EXISTS public.match_presencas (
  match_id uuid NOT NULL REFERENCES public.matches (id) ON DELETE CASCADE,
  athlete_id uuid NOT NULL REFERENCES public.athletes (id) ON DELETE CASCADE,
  vai boolean NOT NULL,
  respondido_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, athlete_id)
);
ALTER TABLE public.match_presencas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "match_presencas admin" ON public.match_presencas;
CREATE POLICY "match_presencas admin" ON public.match_presencas FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
REVOKE ALL ON public.match_presencas FROM anon;

-- ---------------------------------------------------------------------------
-- 2. Conta
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_minha_conta()
RETURNS TABLE (nome text, tipo text, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.full_name, p.profile_type, u.email::text
    FROM public.profiles p JOIN auth.users u ON u.id = p.id
   WHERE p.id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.v2_definir_conta(_tipo text, _nome text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF _tipo NOT IN ('diretor', 'jogador', 'torcedor') THEN
    RAISE EXCEPTION 'Escolha: diretor, jogador ou torcedor.';
  END IF;
  INSERT INTO public.profiles (id, full_name, profile_type)
  VALUES (auth.uid(), coalesce(nullif(trim(_nome), ''), ''), _tipo)
  ON CONFLICT (id) DO UPDATE
     SET profile_type = EXCLUDED.profile_type,
         full_name = coalesce(nullif(trim(_nome), ''), public.profiles.full_name);
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Jogador
-- ---------------------------------------------------------------------------
-- Entra no elenco pelo código de convite que o diretor passa (fica no painel do time).
CREATE OR REPLACE FUNCTION public.v2_entrar_no_elenco(_codigo text, _apelido text, _posicao text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  _t public.teams%ROWTYPE;
  _nome text;
  _atleta uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  SELECT * INTO _t FROM public.teams WHERE invite_code = upper(trim(_codigo));
  IF NOT FOUND THEN RAISE EXCEPTION 'Código não encontrado. Confira com o diretor do time.'; END IF;
  IF _t.status <> 'approved' THEN RAISE EXCEPTION 'Esse time ainda não foi aprovado pela Liga.'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.athletes a JOIN public.teams t2 ON t2.id = a.team_id
     WHERE a.user_id = auth.uid() AND t2.modalidade = _t.modalidade AND t2.id <> _t.id
  ) THEN
    RAISE EXCEPTION 'Você já joga em outro time dessa modalidade nesta temporada.';
  END IF;

  SELECT full_name INTO _nome FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.team_members (team_id, user_id, role, accepted_at)
  VALUES (_t.id, auth.uid(), 'player', now())
  ON CONFLICT (team_id, user_id, role) DO NOTHING;

  SELECT id INTO _atleta FROM public.athletes WHERE user_id = auth.uid() AND team_id = _t.id;
  IF _atleta IS NULL THEN
    INSERT INTO public.athletes (team_id, user_id, full_name, nickname, position)
    VALUES (_t.id, auth.uid(), coalesce(nullif(_nome, ''), 'Jogador'),
            nullif(trim(_apelido), ''), nullif(trim(_posicao), ''))
    RETURNING id INTO _atleta;
  ELSE
    UPDATE public.athletes
       SET nickname = coalesce(nullif(trim(_apelido), ''), nickname),
           position = coalesce(nullif(trim(_posicao), ''), position)
     WHERE id = _atleta;
  END IF;
  RETURN _atleta;
END;
$$;

CREATE OR REPLACE FUNCTION public.v2_sair_do_elenco(_team_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.team_members WHERE team_id = _team_id AND user_id = auth.uid() AND role = 'player';
  -- O registro esportivo (gols, cartões) fica; o atleta só deixa de estar ligado ao time.
  UPDATE public.athletes SET team_id = NULL WHERE team_id = _team_id AND user_id = auth.uid();
END;
$$;

-- Times em que o jogador está, com os números dele na temporada.
CREATE OR REPLACE FUNCTION public.v2_meus_elencos()
RETURNS TABLE (team_id uuid, time_nome text, modalidade public.modalidade_enum, zona public.zona_enum,
  athlete_id uuid, apelido text, posicao text, jogos int, gols int, assistencias int,
  amarelos int, vermelhos int, craque int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT t.id, t.name, t.modalidade, t.zona, a.id, a.nickname, a.position,
         (SELECT count(*) FROM public.match_presencas p JOIN public.matches m ON m.id = p.match_id
           WHERE p.athlete_id = a.id AND p.vai AND m.status IN ('confirmed', 'closed'))::int,
         (SELECT count(*) FROM public.match_events e WHERE e.athlete_id = a.id AND e.kind = 'goal')::int,
         (SELECT count(*) FROM public.match_events e WHERE e.athlete_id = a.id AND e.kind = 'assist')::int,
         (SELECT count(*) FROM public.match_events e WHERE e.athlete_id = a.id AND e.kind = 'yellow_card')::int,
         (SELECT count(*) FROM public.match_events e WHERE e.athlete_id = a.id AND e.kind IN ('red_card', 'direct_red'))::int,
         (SELECT count(*) FROM (
            SELECT v.match_id FROM public.supporter_votes v
             GROUP BY v.match_id, v.athlete_id
            HAVING v.athlete_id = a.id
               AND count(*) = (SELECT max(c) FROM (SELECT count(*) c FROM public.supporter_votes v2
                                                    WHERE v2.match_id = v.match_id GROUP BY v2.athlete_id) x)
          ) y)::int
    FROM public.athletes a
    JOIN public.teams t ON t.id = a.team_id
   WHERE a.user_id = auth.uid()
   ORDER BY t.name;
$$;

-- Jogos do time (próximos e recentes). Público: a agenda da Liga é aberta.
CREATE OR REPLACE FUNCTION public.v2_jogos_do_time(_team_id uuid)
RETURNS TABLE (match_id uuid, status text, quando timestamptz, local text,
  casa_id uuid, casa_nome text, fora_id uuid, fora_nome text, gols_casa int, gols_fora int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT m.id, m.status, m.scheduled_at, m.venue, h.id, h.name, v.id, v.name, m.host_score, m.visitor_score
    FROM public.matches m
    JOIN public.teams h ON h.id = m.host_team_id
    JOIN public.teams v ON v.id = m.visitor_team_id
   WHERE m.temporada IS NOT NULL
     AND _team_id IN (m.host_team_id, m.visitor_team_id)
     AND m.status NOT IN ('proposed', 'cancelled')
   ORDER BY m.scheduled_at DESC NULLS LAST
   LIMIT 30;
$$;

-- Convocação: o jogador do elenco confirma se vai.
CREATE OR REPLACE FUNCTION public.v2_confirmar_presenca(_match uuid, _vai boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  _m public.matches%ROWTYPE;
  _atleta uuid;
BEGIN
  SELECT * INTO _m FROM public.matches WHERE id = _match;
  IF NOT FOUND OR _m.status NOT IN ('scheduled', 'live') THEN
    RAISE EXCEPTION 'A convocação fecha quando o jogo termina.';
  END IF;
  SELECT a.id INTO _atleta FROM public.athletes a
   WHERE a.user_id = auth.uid() AND a.team_id IN (_m.host_team_id, _m.visitor_team_id)
   LIMIT 1;
  IF _atleta IS NULL THEN RAISE EXCEPTION 'Você não está no elenco de nenhum dos dois times.'; END IF;
  INSERT INTO public.match_presencas (match_id, athlete_id, vai)
  VALUES (_match, _atleta, _vai)
  ON CONFLICT (match_id, athlete_id) DO UPDATE SET vai = EXCLUDED.vai, respondido_em = now();
END;
$$;

-- Minha resposta de presença nos jogos dos meus times.
CREATE OR REPLACE FUNCTION public.v2_minhas_presencas()
RETURNS TABLE (match_id uuid, vai boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.match_id, p.vai FROM public.match_presencas p
    JOIN public.athletes a ON a.id = p.athlete_id
   WHERE a.user_id = auth.uid();
$$;

-- Diretor: elenco do time e presença num jogo.
CREATE OR REPLACE FUNCTION public.v2_elenco(_team_id uuid, _match uuid DEFAULT NULL)
RETURNS TABLE (athlete_id uuid, nome text, apelido text, posicao text, vai boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.v2_e_diretor(_team_id) THEN RAISE EXCEPTION 'Só o diretor vê o elenco.'; END IF;
  RETURN QUERY
    SELECT a.id, a.full_name, a.nickname, a.position, p.vai
      FROM public.athletes a
      LEFT JOIN public.match_presencas p ON p.athlete_id = a.id AND p.match_id = _match
     WHERE a.team_id = _team_id
     ORDER BY a.full_name;
END;
$$;

CREATE OR REPLACE FUNCTION public.v2_codigo_do_time(_team_id uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.v2_e_diretor(_team_id) THEN RAISE EXCEPTION 'Só o diretor vê o código.'; END IF;
  RETURN (SELECT invite_code FROM public.teams WHERE id = _team_id);
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Torcedor
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.v2_seguir_time(_team_id uuid, _seguir boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF _seguir THEN
    IF NOT EXISTS (SELECT 1 FROM public.teams WHERE id = _team_id AND status = 'approved') THEN
      RAISE EXCEPTION 'Time não encontrado.';
    END IF;
    INSERT INTO public.team_follows (user_id, team_id) VALUES (auth.uid(), _team_id) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.team_follows WHERE user_id = auth.uid() AND team_id = _team_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.v2_times_seguidos()
RETURNS TABLE (team_id uuid, nome text, modalidade public.modalidade_enum, zona public.zona_enum, ranking_tipo text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT t.id, t.name, t.modalidade, t.zona, t.ranking_tipo
    FROM public.team_follows f JOIN public.teams t ON t.id = f.team_id
   WHERE f.user_id = auth.uid()
   ORDER BY t.name;
$$;

-- Avisos no app: próximos jogos (7 dias) e resultados (7 dias) dos times seguidos e dos elencos.
CREATE OR REPLACE FUNCTION public.v2_avisos()
RETURNS TABLE (match_id uuid, tipo text, quando timestamptz, local text, casa_nome text, fora_nome text,
  gols_casa int, gols_fora int, voto_aberto boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH meus AS (
    SELECT team_id FROM public.team_follows WHERE user_id = auth.uid()
    UNION SELECT team_id FROM public.athletes WHERE user_id = auth.uid() AND team_id IS NOT NULL
  )
  SELECT m.id,
         CASE WHEN m.status IN ('confirmed', 'closed') THEN 'resultado' ELSE 'proximo' END,
         m.scheduled_at, m.venue, h.name, v.name, m.host_score, m.visitor_score,
         (m.status IN ('confirmed', 'closed') AND m.visitor_confirmed_at > now() - interval '48 hours')
    FROM public.matches m
    JOIN public.teams h ON h.id = m.host_team_id
    JOIN public.teams v ON v.id = m.visitor_team_id
   WHERE (m.host_team_id IN (SELECT team_id FROM meus) OR m.visitor_team_id IN (SELECT team_id FROM meus))
     AND m.temporada IS NOT NULL
     AND (
       (m.status IN ('scheduled', 'live') AND m.scheduled_at BETWEEN now() - interval '6 hours' AND now() + interval '7 days')
       OR (m.status IN ('confirmed', 'closed') AND coalesce(m.visitor_confirmed_at, m.scheduled_at) > now() - interval '7 days')
     )
   ORDER BY m.scheduled_at;
$$;

-- ---------------------------------------------------------------------------
-- 5. Craque do jogo
-- ---------------------------------------------------------------------------
-- Atletas dos dois times do jogo, para a votação. Público (nome e apelido apenas).
CREATE OR REPLACE FUNCTION public.v2_craque_opcoes(_match uuid)
RETURNS TABLE (athlete_id uuid, nome text, apelido text, time_nome text, votos int, meu_voto boolean, aberto boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH m AS (SELECT * FROM public.matches WHERE id = _match)
  SELECT a.id, a.full_name, a.nickname, t.name,
         (SELECT count(*) FROM public.supporter_votes v WHERE v.match_id = _match AND v.athlete_id = a.id)::int,
         EXISTS (SELECT 1 FROM public.supporter_votes v WHERE v.match_id = _match AND v.athlete_id = a.id
                  AND v.user_id = auth.uid()),
         ((SELECT status FROM m) IN ('confirmed', 'closed')
          AND (SELECT visitor_confirmed_at FROM m) > now() - interval '48 hours')
    FROM public.athletes a
    JOIN public.teams t ON t.id = a.team_id
   WHERE a.team_id IN ((SELECT host_team_id FROM m), (SELECT visitor_team_id FROM m))
   ORDER BY 5 DESC, a.full_name;
$$;

CREATE OR REPLACE FUNCTION public.v2_votar_craque(_match uuid, _athlete uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  _m public.matches%ROWTYPE;
  _time uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para votar.'; END IF;
  SELECT * INTO _m FROM public.matches WHERE id = _match;
  IF NOT FOUND OR _m.status NOT IN ('confirmed', 'closed')
     OR _m.visitor_confirmed_at IS NULL OR _m.visitor_confirmed_at < now() - interval '48 hours' THEN
    RAISE EXCEPTION 'A votação abre com o placar confirmado e fica aberta por 48 horas.';
  END IF;
  SELECT team_id INTO _time FROM public.athletes WHERE id = _athlete;
  IF _time IS NULL OR _time NOT IN (_m.host_team_id, _m.visitor_team_id) THEN
    RAISE EXCEPTION 'Esse jogador não jogou essa partida.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.athletes WHERE id = _athlete AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Não vale votar em você mesmo.';
  END IF;
  INSERT INTO public.supporter_votes (user_id, match_id, athlete_id, team_id, rating)
  VALUES (auth.uid(), _match, _athlete, _time, 5)
  ON CONFLICT (user_id, match_id) DO UPDATE
     SET athlete_id = EXCLUDED.athlete_id, team_id = EXCLUDED.team_id, updated_at = now();
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Permissões
-- ---------------------------------------------------------------------------
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'v2_minha_conta()', 'v2_definir_conta(text, text)', 'v2_entrar_no_elenco(text, text, text)',
    'v2_sair_do_elenco(uuid)', 'v2_meus_elencos()', 'v2_confirmar_presenca(uuid, boolean)',
    'v2_minhas_presencas()', 'v2_elenco(uuid, uuid)', 'v2_codigo_do_time(uuid)',
    'v2_seguir_time(uuid, boolean)', 'v2_times_seguidos()', 'v2_avisos()', 'v2_votar_craque(uuid, uuid)'
  ] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM anon, PUBLIC', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION public.v2_jogos_do_time(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.v2_craque_opcoes(uuid) TO anon, authenticated;
