-- Testes do lançamento: travas de segurança, painel da organização, cancelamento, janela da 1ª fase.
-- Roda dentro de uma transação e desfaz tudo no fim (ROLLBACK).
-- Uso: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/lancamento.sql
-- Nunca rode em produção: ele cria usuários e times de teste (desfeitos no fim).

BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'admin@liga.test', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'casa@liga.test', '{"full_name":"Carlos Mandante"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'fora@liga.test', '{"full_name":"Vitor Visitante"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'curioso@liga.test', '{"full_name":"Curioso"}'),
  ('00000000-0000-0000-0000-0000000000a5', 'jogador@liga.test', '{"full_name":"Jogador Um"}');
INSERT INTO public.profiles (id, full_name)
SELECT id, raw_user_meta_data->>'full_name' FROM auth.users WHERE email LIKE '%@liga.test'
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-0000-0000-0000000000a1', 'admin');
INSERT INTO public.competitions (id, name, season, zona, modalidade, starts_at, primeira_fase_ate) VALUES
  ('00000000-0000-0000-0000-00000000c0a0', 'Antiga Norte 2026', 2026, 'norte', 'campo', NULL, NULL),
  ('00000000-0000-0000-0000-00000000c0a1', 'Norte Campo 2027', 2027, 'norte', 'campo',
   (now() + interval '30 days')::date, (now() + interval '200 days')::date);

CREATE SCHEMA teste;
GRANT USAGE ON SCHEMA teste TO anon, authenticated;
CREATE FUNCTION teste.como(_uid text) RETURNS void LANGUAGE sql AS
$$ SELECT set_config('request.jwt.claim.sub', _uid, true); $$;

CREATE FUNCTION teste.espera_erro(_sql text, _trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE _sql;
  RAISE EXCEPTION 'TESTE FALHOU: era para dar erro (%): %', _trecho, _sql;
EXCEPTION WHEN raise_exception OR insufficient_privilege THEN
  IF SQLERRM LIKE 'TESTE FALHOU%' THEN RAISE; END IF;
  IF position(_trecho IN SQLERRM) = 0 THEN
    RAISE EXCEPTION 'TESTE FALHOU: erro diferente do esperado. Esperado "%", veio "%"', _trecho, SQLERRM;
  END IF;
END $$;

CREATE TABLE teste.ids (nome text PRIMARY KEY, id uuid);
GRANT SELECT ON teste.ids TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Regras
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _admin text := '00000000-0000-0000-0000-0000000000a1';
  _dc text := '00000000-0000-0000-0000-0000000000a2';
  _df text := '00000000-0000-0000-0000-0000000000a3';
  _dz text := '00000000-0000-0000-0000-0000000000a4';
  _jog text := '00000000-0000-0000-0000-0000000000a5';
  _c uuid; _f uuid; _c2 uuid; _j uuid; _j2 uuid; _j3 uuid; _atl uuid;
  _r record;
BEGIN
  -- WhatsApp: aceita os formatos que as pessoas digitam e recusa o que não é número
  ASSERT public.v2_whatsapp('(11) 95436-5533') = '5511954365533';
  ASSERT public.v2_whatsapp('+55 11 95436 5533') = '5511954365533';
  ASSERT public.v2_whatsapp('011954365533') = '5511954365533';
  ASSERT public.v2_whatsapp('(55) 99999-1234') = '5555999991234', 'DDD 55 não é confundido com o código do país';
  ASSERT public.v2_whatsapp('1123456789') = '551123456789', 'fixo com DDD';
  ASSERT public.v2_whatsapp('954365533') IS NULL AND public.v2_whatsapp('') IS NULL AND public.v2_whatsapp(NULL) IS NULL;

  PERFORM teste.como(_dc);
  _c := public.v2_inscrever_time('Casa FC', 'norte', 'campo', 4::smallint, 'Vila Medeiros', '11988880001');
  PERFORM teste.como(_df);
  _f := public.v2_inscrever_time('Fora EC', 'norte', 'campo', 0::smallint, 'Jaçanã', '11988880002');
  INSERT INTO teste.ids VALUES ('casa', _c), ('fora', _f);

  -- painel é só da organização
  PERFORM teste.espera_erro('SELECT * FROM public.v2_admin_times()', 'só da organização');
  PERFORM teste.espera_erro('SELECT * FROM public.v2_admin_jogos()', 'só da organização');
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_aprovar_time(%L)', _f), 'Só a organização');
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_recusar_time(%L, ''x'')', _c), 'Só a organização');
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_decidir_jogo(%L, ''cancelar'', NULL, NULL)', _c), 'Só a organização');
  ASSERT NOT public.v2_sou_admin();

  PERFORM teste.como(_admin);
  ASSERT public.v2_sou_admin();
  SELECT * INTO _r FROM public.v2_admin_times() WHERE team_id = _c;
  ASSERT _r.status = 'pending' AND _r.whatsapp = '5511988880001' AND _r.diretor = 'Carlos Mandante'
     AND _r.email = 'casa@liga.test', 'painel mostra quem chamar';

  -- recusa exige motivo, o diretor lê, corrige e se inscreve de novo sem travar
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_recusar_time(%L, ''  '')', _c), 'motivo');
  PERFORM public.v2_admin_recusar_time(_c, 'Nome incompleto');
  PERFORM teste.como(_dc);
  ASSERT (SELECT motivo FROM public.v2_meus_times() WHERE team_id = _c) = 'Nome incompleto';
  _c2 := public.v2_inscrever_time('Casa Futebol Clube', 'norte', 'campo', 4::smallint, 'Vila Medeiros', '11988880001');
  ASSERT _c2 = _c, 'reaproveita a inscrição recusada';
  ASSERT (SELECT status || '/' || name || '/' || coalesce(rejected_reason, '-') FROM public.teams WHERE id = _c) = 'pending/Casa Futebol Clube/-';

  -- aprova na competição mais nova do setor e da modalidade
  PERFORM teste.como(_admin);
  PERFORM public.v2_admin_aprovar_time(_c);
  PERFORM public.v2_admin_aprovar_time(_f);
  ASSERT (SELECT competition_id FROM public.teams WHERE id = _c) = '00000000-0000-0000-0000-00000000c0a1';
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_aprovar_time(%L)', _c), 'já está aprovado');

  -- fundador conta da inscrição, não da aprovação
  UPDATE public.teams SET created_at = '2027-02-28 23:30:00-03', fundador = false, status = 'pending' WHERE id = _f;
  PERFORM public.v2_admin_aprovar_time(_f);
  ASSERT (SELECT fundador FROM public.teams WHERE id = _f), 'inscrito em 28/02 à noite é fundador';
  UPDATE public.teams SET created_at = '2027-03-01 00:00:01-03', fundador = false, status = 'pending' WHERE id = _f;
  PERFORM public.v2_admin_aprovar_time(_f);
  ASSERT NOT (SELECT fundador FROM public.teams WHERE id = _f), 'inscrito em 01/03 não é fundador';

  -- convite: os dois diretores se veem; quem está de fora não vê ninguém
  PERFORM teste.como(_dc);
  _j := public.v2_propor_jogo(_c, _f, true, now() + interval '1 hour', 'Campo da Casa', 'registrado');
  ASSERT (SELECT whatsapp FROM public.v2_contato_adversario(_j)) = '5511988880002';
  ASSERT (SELECT diretor FROM public.v2_contato_adversario(_j)) = 'Vitor', 'só o primeiro nome';
  PERFORM teste.como(_df);
  ASSERT (SELECT whatsapp FROM public.v2_contato_adversario(_j)) = '5511988880001';
  PERFORM teste.como(_dz);
  ASSERT NOT EXISTS (SELECT 1 FROM public.v2_contato_adversario(_j)), 'curioso não vê o número de ninguém';

  -- cancelar: um pede, o outro concorda
  PERFORM teste.como(_df);
  PERFORM public.v2_responder_convite(_j, true);
  PERFORM teste.como(_dz);
  PERFORM teste.espera_erro(format('SELECT public.v2_cancelar_jogo(%L, true)', _j), 'diretores dos dois times');
  PERFORM teste.como(_df);
  ASSERT public.v2_cancelar_jogo(_j, true) = 'pedido';
  ASSERT public.v2_cancelar_jogo(_j, true) = 'pedido', 'pedir de novo não cancela sozinho';
  ASSERT (SELECT cancelamento FROM public.v2_meus_jogos() WHERE match_id = _j) = 'meu';
  PERFORM teste.como(_dc);
  ASSERT (SELECT cancelamento FROM public.v2_meus_jogos() WHERE match_id = _j) = 'deles';
  ASSERT public.v2_cancelar_jogo(_j, false) = 'mantido';
  ASSERT (SELECT status FROM public.matches WHERE id = _j) = 'scheduled';
  PERFORM public.v2_cancelar_jogo(_j, true);
  PERFORM teste.como(_df);
  ASSERT public.v2_cancelar_jogo(_j, true) = 'cancelado';
  ASSERT (SELECT status FROM public.matches WHERE id = _j) = 'cancelled';

  -- pré-temporada: registra e joga, mas não vale ponto nem gasta o confronto do ano
  PERFORM teste.como(_dc);
  _j := public.v2_propor_jogo(_c, _f, true, now() + interval '1 hour', 'Campo da Casa', 'registrado');
  ASSERT NOT (SELECT vale_ponto FROM public.v2_meus_jogos() WHERE match_id = _j);
  PERFORM teste.como(_admin);
  UPDATE public.matches SET status = 'scheduled' WHERE id = _j;
  PERFORM public.v2_admin_decidir_jogo(_j, 'placar', 4, 0);
  ASSERT (SELECT jogos FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _c) = 0, 'pré-temporada fora do ranking';

  -- dentro da 1ª fase vale, e o mesmo confronto na mesma casa não se repete
  PERFORM teste.como(_dc);
  _j2 := public.v2_propor_jogo(_c, _f, true, now() + interval '40 days', 'Campo da Casa', 'desafio');
  ASSERT (SELECT vale_ponto FROM public.v2_meus_jogos() WHERE match_id = _j2);
  PERFORM teste.espera_erro(format('SELECT public.v2_propor_jogo(%L, %L, true, now() + interval ''60 days'')', _c, _f), 'já foi marcado');

  -- decisão da Liga numa disputa
  PERFORM teste.como(_admin);
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_decidir_jogo(%L, ''placar'', 1, 1)', _j2), 'ainda não aceitou');
  UPDATE public.matches SET status = 'disputed', host_score = 2, visitor_score = 0, dispute_reason = 'Foi 2 a 1' WHERE id = _j2;
  SELECT * INTO _r FROM public.v2_admin_jogos() WHERE match_id = _j2;
  ASSERT _r.motivo = 'Foi 2 a 1' AND _r.casa_whatsapp = '5511988880001' AND _r.vale_ponto;
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_decidir_jogo(%L, ''placar'', NULL, 1)', _j2), 'placar que vale');
  PERFORM public.v2_admin_decidir_jogo(_j2, 'placar', 2, 1);
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _c;
  ASSERT _r.jogos = 1 AND _r.pontos = 3 AND _r.gols_contra = 1;

  -- W.O.: 3x0 e -1 ponto para quem faltou; dá para corrigir depois
  PERFORM public.v2_admin_decidir_jogo(_j2, 'wo_fora', NULL, NULL);
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _f;
  ASSERT _r.pontos = -1 AND _r.wo = 1 AND _r.gols_contra = 3;
  ASSERT (SELECT status FROM public.v2_admin_jogos() WHERE match_id = _j2) = 'wo_visitor', 'encerrado recente segue no painel, para corrigir';
  UPDATE public.matches SET scheduled_at = now() - interval '15 days' WHERE id = _j;
  ASSERT NOT EXISTS (SELECT 1 FROM public.v2_admin_jogos() WHERE match_id = _j), 'encerrado há mais de 14 dias sai do painel';
  PERFORM public.v2_admin_decidir_jogo(_j2, 'cancelar', NULL, NULL);
  ASSERT (SELECT jogos FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _c) = 0;
  PERFORM teste.espera_erro(format('SELECT public.v2_admin_decidir_jogo(%L, ''placar'', 1, 1)', _j2), 'não existe mais');

  -- tudo que a Liga decide fica registrado
  ASSERT (SELECT count(*) FROM public.admin_audit_log WHERE entity_id = _j2::text) = 3;
  ASSERT EXISTS (SELECT 1 FROM public.admin_audit_log WHERE action = 'recusar_time' AND metadata ->> 'motivo' = 'Nome incompleto'
                   AND actor_email = 'admin@liga.test');

  -- elenco: jogador entra pelo código, diretor vê e pode tirar; outro diretor não
  PERFORM teste.como(_jog);
  _atl := public.v2_entrar_no_elenco((SELECT invite_code FROM public.teams WHERE id = _c), 'Um', 'Atacante');
  PERFORM teste.como(_df);
  PERFORM teste.espera_erro(format('SELECT public.v2_tirar_do_elenco(%L)', _atl), 'Só o diretor');
  PERFORM teste.como(_dc);
  ASSERT (SELECT count(*) FROM public.v2_elenco(_c)) = 1;
  PERFORM public.v2_tirar_do_elenco(_atl);
  ASSERT (SELECT count(*) FROM public.v2_elenco(_c)) = 0;
  PERFORM teste.como(_jog);
  _atl := public.v2_entrar_no_elenco((SELECT invite_code FROM public.teams WHERE id = _c), 'Um', 'Atacante');

  -- tirar um time da Liga derruba os jogos marcados dele
  PERFORM teste.como(_dc);
  _j3 := public.v2_propor_jogo(_c, _f, true, now() + interval '45 days');
  PERFORM teste.como(_admin);
  PERFORM public.v2_admin_recusar_time(_f, '3 W.O.');
  ASSERT (SELECT status FROM public.matches WHERE id = _j3) = 'cancelled';
  UPDATE public.teams SET status = 'approved' WHERE id = _f;

  -- conta: diretor não fica sem WhatsApp; jogador pode deixar em branco
  PERFORM teste.como(_dc);
  PERFORM teste.espera_erro('SELECT public.v2_definir_conta(''diretor'', ''Carlos'', '''')', 'precisa deixar um WhatsApp');
  PERFORM public.v2_definir_conta('diretor', 'Carlos', '(11) 97777-0001');
  ASSERT (SELECT whatsapp FROM public.v2_minha_conta()) = '5511977770001';
  PERFORM teste.como(_jog);
  PERFORM public.v2_definir_conta('jogador', 'Jogador Um', '');
  ASSERT (SELECT whatsapp FROM public.v2_minha_conta()) IS NULL;

  -- jogo marcado para testar o upload da foto
  PERFORM teste.como(_dc);
  _j := public.v2_propor_jogo(_c, _f, true, now() + interval '2 hours');
  PERFORM teste.como(_df);
  PERFORM public.v2_responder_convite(_j, true);
  INSERT INTO teste.ids VALUES ('jogo', _j);

  ASSERT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'v2-autoconfirmar-placares'), 'rotina de hora em hora criada';
  RAISE NOTICE 'lancamento: regras ok';
END $$;

-- ---------------------------------------------------------------------------
-- 2. Limite de 2 jogos por semana vale para quem aceita
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _c uuid := (SELECT id FROM teste.ids WHERE nome = 'casa');
  _f uuid := (SELECT id FROM teste.ids WHERE nome = 'fora');
  _segunda timestamptz := (date_trunc('week', now() + interval '60 days') + interval '12 hours') AT TIME ZONE 'America/Sao_Paulo';
  _o uuid[]; _x uuid; _j uuid[]; i int;
BEGIN
  FOR i IN 1..3 LOOP
    INSERT INTO auth.users (id, email) VALUES (gen_random_uuid(), 'extra' || i || '@liga.test') RETURNING id INTO _x;
    INSERT INTO public.teams (name, short_name, manager_id, registration_type, status, zona, modalidade, competition_id)
    VALUES ('Extra ' || i, 'E' || i, _x, 'host', 'approved', 'norte', 'campo', '00000000-0000-0000-0000-00000000c0a1')
    RETURNING id INTO _x;
    _o := _o || _x;
  END LOOP;
  FOR i IN 1..3 LOOP
    INSERT INTO public.matches (competition_id, host_team_id, visitor_team_id, round, stage, status, scheduled_at, temporada, proposto_por)
    VALUES ('00000000-0000-0000-0000-00000000c0a1', _o[i], _f, 0, 'group', 'proposed', _segunda + (i || ' days')::interval, 2027,
            (SELECT manager_id FROM public.teams WHERE id = _o[i]))
    RETURNING id INTO _x;
    _j := _j || _x;
  END LOOP;
  PERFORM teste.como('00000000-0000-0000-0000-0000000000a3');
  PERFORM public.v2_responder_convite(_j[1], true);
  PERFORM public.v2_responder_convite(_j[2], true);
  PERFORM teste.espera_erro(format('SELECT public.v2_responder_convite(%L, true)', _j[3]), 'já tem 2 jogos');
  RAISE NOTICE 'lancamento: limite semanal ok';
END $$;

-- ---------------------------------------------------------------------------
-- 3. Porta fechada: com login, mas sem passar pelas funções
-- ---------------------------------------------------------------------------
SELECT teste.como('00000000-0000-0000-0000-0000000000a2');
SET LOCAL ROLE authenticated;
SELECT teste.espera_erro('UPDATE public.teams SET status = ''approved'', fundador = true', 'permission denied');
SELECT teste.espera_erro('INSERT INTO public.teams (name, short_name, manager_id, registration_type, status, invite_code) VALUES (''X'', ''X'', auth.uid(), ''host'', ''approved'', ''ABCDEFGH'')', 'permission denied');
SELECT teste.espera_erro('UPDATE public.athletes SET verified = true', 'permission denied');
SELECT teste.espera_erro('SELECT full_name FROM public.athletes', 'permission denied');
SELECT teste.espera_erro('INSERT INTO public.supporter_votes (user_id, match_id, athlete_id, team_id, rating) VALUES (auth.uid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 5)', 'permission denied');
SELECT teste.espera_erro('UPDATE public.matches SET host_score = 9', 'permission denied');
SELECT teste.espera_erro('SELECT phone FROM public.profiles', 'permission denied');
SELECT teste.espera_erro('SELECT public.v2_registrar_acao(''x'', ''x'', NULL, NULL)', 'permission denied');

-- foto de check-in: diretor do jogo sobe na pasta do jogo, e só nela
INSERT INTO storage.objects (bucket_id, name, owner)
SELECT 'checkins', id || '/ok.jpg', auth.uid() FROM teste.ids WHERE nome = 'jogo';
SELECT teste.espera_erro('INSERT INTO storage.objects (bucket_id, name, owner) VALUES (''checkins'', ''solta.jpg'', auth.uid())', 'row-level security');
SELECT teste.espera_erro(format('INSERT INTO storage.objects (bucket_id, name, owner) VALUES (''checkins'', %L, auth.uid())', gen_random_uuid() || '/x.jpg'), 'row-level security');
RESET ROLE;
SELECT teste.como('00000000-0000-0000-0000-0000000000a4');
SET LOCAL ROLE authenticated;
SELECT teste.espera_erro(format('INSERT INTO storage.objects (bucket_id, name, owner) VALUES (''checkins'', %L, auth.uid())', (SELECT id FROM teste.ids WHERE nome = 'jogo') || '/intruso.jpg'), 'row-level security');
RESET ROLE;

-- ---------------------------------------------------------------------------
-- 4. Porta fechada: sem login
-- ---------------------------------------------------------------------------
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
SELECT count(*) >= 0 AS ranking_publico FROM public.v2_ranking('norte', 2027::smallint);
SELECT count(*) >= 0 AS times_publicos FROM public.v2_times_do_setor('norte');
SELECT teste.espera_erro('SELECT full_name FROM public.athletes', 'permission denied');
SELECT teste.espera_erro('SELECT name FROM public.teams', 'permission denied');
SELECT teste.espera_erro('SELECT * FROM public.matches', 'permission denied');
SELECT teste.espera_erro('SELECT * FROM public.v2_admin_times()', 'permission denied');
SELECT teste.espera_erro('SELECT * FROM public.v2_contato_adversario(gen_random_uuid())', 'permission denied');
SELECT teste.espera_erro('SELECT * FROM public.v2_minha_conta()', 'permission denied');
SELECT count(*) = 0 AS sem_listagem_de_fotos FROM storage.objects WHERE bucket_id = 'checkins' \gset
RESET ROLE;
\if :sem_listagem_de_fotos
\else
  DO $$ BEGIN RAISE EXCEPTION 'TESTE FALHOU: visitante sem login lista as fotos'; END $$;
\endif

\echo 'lancamento.sql: todos os testes passaram'
ROLLBACK;
