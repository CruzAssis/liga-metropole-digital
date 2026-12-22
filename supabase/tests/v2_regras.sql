-- Testes das regras v2 da Liga Metrópole SP.
-- Roda dentro de uma transação e desfaz tudo no fim (ROLLBACK).
-- Uso: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/v2_regras.sql
-- Nunca rode em produção: ele cria usuários e times de teste (desfeitos no fim).

BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'admin@liga.test', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'mandante@liga.test', '{"full_name":"Diretor Mandante"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'visitante@liga.test', '{"full_name":"Diretor Visitante"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'misto@liga.test', '{"full_name":"Diretor Misto"}');
INSERT INTO public.profiles (id, full_name)
SELECT id, raw_user_meta_data->>'full_name' FROM auth.users WHERE email LIKE '%@liga.test'
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-0000-0000-0000000000a1', 'admin');
INSERT INTO public.competitions (id, name, season, zona, modalidade) VALUES
  ('00000000-0000-0000-0000-00000000c001', 'Teste Norte 2027', 2027, 'norte', 'campo'),
  ('00000000-0000-0000-0000-00000000c002', 'Teste Leste 2027', 2027, 'leste', 'campo'),
  ('00000000-0000-0000-0000-00000000c003', 'Teste Norte Fut 7 2027', 2027, 'norte', 'fut7'),
  ('00000000-0000-0000-0000-00000000c004', 'Teste Norte Campo B 2027', 2027, 'norte', 'campo');

CREATE FUNCTION pg_temp.como(_uid text) RETURNS void LANGUAGE sql AS
$$ SELECT set_config('request.jwt.claim.sub', _uid, true); $$;

-- Simula o upload da foto do jogo (o check-in só aceita foto que existe no storage).
CREATE FUNCTION pg_temp.foto(_jogo uuid) RETURNS text LANGUAGE sql AS $$
  INSERT INTO storage.objects (bucket_id, name) VALUES ('checkins', _jogo || '/foto.jpg') ON CONFLICT DO NOTHING;
  SELECT 'https://exemplo.supabase.co/storage/v1/object/public/checkins/' || _jogo || '/foto.jpg';
$$;
-- Adianta o relógio de um jogo: passa a ter começado há 2 horas.
CREATE FUNCTION pg_temp.ja_jogou(_jogo uuid) RETURNS void LANGUAGE sql AS
$$ UPDATE public.matches SET scheduled_at = now() - interval '2 hours' WHERE id = _jogo; $$;

-- Espera que o comando dê erro com o trecho de mensagem indicado.
CREATE FUNCTION pg_temp.espera_erro(_sql text, _trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE _sql;
  RAISE EXCEPTION 'TESTE FALHOU: era para dar erro (%): %', _trecho, _sql;
EXCEPTION WHEN raise_exception OR insufficient_privilege THEN
  IF SQLERRM LIKE 'TESTE FALHOU%' THEN RAISE; END IF;
  IF position(_trecho IN SQLERRM) = 0 THEN
    RAISE EXCEPTION 'TESTE FALHOU: erro diferente do esperado. Esperado "%", veio "%"', _trecho, SQLERRM;
  END IF;
END $$;

DO $$
DECLARE
  _admin text := '00000000-0000-0000-0000-0000000000a1';
  _dm text := '00000000-0000-0000-0000-0000000000a2';
  _dv text := '00000000-0000-0000-0000-0000000000a3';
  _dx text := '00000000-0000-0000-0000-0000000000a4';
  _tm uuid; _tv uuid; _tx uuid; _t7 uuid;
  _j1 uuid; _j2 uuid; _j3 uuid;
  _r record;
BEGIN
  -- inscrição: o tipo sai de quantas vezes por mês o time tem o campo ou a quadra
  PERFORM pg_temp.como(_dm);
  _tm := public.v2_inscrever_time('Mandante FC', 'norte', 'campo', 4::smallint, 'Vila Medeiros', '(11) 98888-0001');
  PERFORM pg_temp.como(_dv);
  _tv := public.v2_inscrever_time('Visitante EC', 'norte', 'campo', 0::smallint, 'Jaçanã', '11 98888-0002');
  -- inscrições abertas só no Norte: outro setor é recusado na inscrição
  PERFORM pg_temp.como(_dx);
  PERFORM pg_temp.espera_erro(
    'SELECT public.v2_inscrever_time(''Misto da Leste'', ''leste'', ''campo'', 2::smallint, ''Penha'', ''11988880003'')',
    'só para o Setor Norte');
  PERFORM pg_temp.espera_erro(
    'SELECT public.v2_inscrever_time(''Misto do Norte'', ''norte'', ''campo'', 2::smallint, ''Penha'', ''988880003'')',
    'WhatsApp com DDD');
  _tx := public.v2_inscrever_time('Misto do Norte', 'norte', 'campo', 2::smallint, 'Penha', '+55 11 98888-0003');
  ASSERT (SELECT whatsapp FROM public.v2_minha_conta()) = '5511988880003', 'WhatsApp guardado só com dígitos e 55';

  -- um time por diretor em cada modalidade
  PERFORM pg_temp.como(_dm);
  _t7 := public.v2_inscrever_time('Mandante Society', 'norte', 'fut7', 4::smallint, 'Vila Medeiros', '11988880001');
  PERFORM pg_temp.espera_erro('SELECT public.v2_inscrever_time(''Outro FC'', ''norte'', ''campo'', 0::smallint, NULL, ''11988880001'')', 'nessa modalidade');
  ASSERT (SELECT modalidade FROM public.teams WHERE id = _t7) = 'fut7';
  ASSERT (SELECT modalidade FROM public.teams WHERE id = _tm) = 'campo';

  ASSERT (SELECT registration_type FROM public.teams WHERE id = _tm) = 'host';
  ASSERT (SELECT registration_type FROM public.teams WHERE id = _tv) = 'visitor';
  ASSERT (SELECT registration_type FROM public.teams WHERE id = _tx) = 'mixed';
  ASSERT (SELECT ranking_tipo FROM public.teams WHERE id = _tx) = 'mandantes', 'misto joga no ranking de mandantes';

  -- só a organização aprova
  PERFORM pg_temp.como(_dm);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_aprovar_time(%L, %L)', _tm, '00000000-0000-0000-0000-00000000c001'), 'Só a organização');

  PERFORM pg_temp.como(_admin);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_aprovar_time(%L, %L)', _t7, '00000000-0000-0000-0000-00000000c001'), 'outra modalidade');
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_aprovar_time(%L, %L)', _tm, '00000000-0000-0000-0000-00000000c002'), 'outro setor');
  ASSERT public.v2_aprovar_time(_t7, '00000000-0000-0000-0000-00000000c003') = 'aprovado';
  ASSERT public.v2_aprovar_time(_tm, '00000000-0000-0000-0000-00000000c001') = 'aprovado';
  ASSERT public.v2_aprovar_time(_tv, '00000000-0000-0000-0000-00000000c001') = 'aprovado';
  ASSERT public.v2_aprovar_time(_tx, '00000000-0000-0000-0000-00000000c004') = 'aprovado';

  -- jogo 1: mandante x visitante, com check-in, placar e confirmação
  PERFORM pg_temp.como(_dm);
  _j1 := public.v2_propor_jogo(_tm, _tv, true, now() + interval '1 hour', 'Campo do Mandante', 'registrado');
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_responder_convite(%L, true)', _j1), 'outro time');
  PERFORM pg_temp.como(_dv);
  PERFORM public.v2_responder_convite(_j1, true);
  PERFORM pg_temp.como(_dm);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_lancar_placar(%L, 1, 0)', _j1), 'check-in');
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_checkin(%L, %L, 0, 0)', _j1, 'https://outro-site.com/foto.jpg'), 'não chegou');
  PERFORM public.v2_checkin(_j1, pg_temp.foto(_j1), -23.48, -46.58);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_lancar_placar(%L, 1, 0)', _j1), 'depois do horário');
  PERFORM pg_temp.ja_jogou(_j1);
  PERFORM pg_temp.como(_dv);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_lancar_placar(%L, 0, 5)', _j1), 'time da casa');
  PERFORM pg_temp.como(_dm);
  -- errou o placar: corrige antes de o visitante confirmar
  PERFORM public.v2_lancar_placar(_j1, 1, 3);
  PERFORM public.v2_lancar_placar(_j1, 3, 1);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_confirmar_placar(%L, true)', _j1), 'visitante');
  PERFORM pg_temp.como(_dv);
  PERFORM public.v2_confirmar_placar(_j1, true);
  PERFORM public.v2_avaliar_adversario(_j1, _tv, 5::smallint, 4::smallint, 5::smallint, 5::smallint, 'Campo bom');

  -- o mesmo confronto não se repete no mesmo campo; visitante não é time da casa;
  -- times de modalidades diferentes não se enfrentam
  PERFORM pg_temp.como(_dm);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_propor_jogo(%L, %L, true, now() + interval ''10 days'', NULL, ''desafio'')', _t7, _tv), 'mesma modalidade');
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_propor_jogo(%L, %L, true, now() + interval ''8 days'', NULL, ''registrado'')', _tm, _tv), 'já foi marcado');
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_propor_jogo(%L, %L, false, now() + interval ''9 days'', NULL, ''registrado'')', _tm, _tv), 'precisa ter campo');

  -- jogo 2: misto do Norte recebe visitante do Norte; placar se confirma sozinho em 48 h
  PERFORM pg_temp.como(_dx);
  _j2 := public.v2_propor_jogo(_tx, _tv, true, now() + interval '2 hours', 'Campo da Penha', 'desafio');
  PERFORM pg_temp.como(_dv);
  PERFORM public.v2_responder_convite(_j2, true);
  PERFORM public.v2_checkin(_j2, pg_temp.foto(_j2), -23.52, -46.54);
  PERFORM pg_temp.ja_jogou(_j2);
  PERFORM pg_temp.como(_dx);
  PERFORM public.v2_lancar_placar(_j2, 0, 2);
  UPDATE public.matches SET host_filled_at = now() - interval '49 hours' WHERE id = _j2;
  ASSERT public.v2_autoconfirmar_placares() >= 1;
  ASSERT (SELECT status FROM public.matches WHERE id = _j2) = 'confirmed';

  -- check-in só abre 3 horas antes
  PERFORM pg_temp.como(_dm);
  _j3 := public.v2_propor_jogo(_tm, _tx, true, now() + interval '3 days', NULL, 'desafio');
  PERFORM pg_temp.como(_dx);
  PERFORM public.v2_responder_convite(_j3, true);
  PERFORM pg_temp.espera_erro(format('SELECT public.v2_checkin(%L, %L, 0, 0)', _j3, 'https://exemplo/3.jpg'), '3 horas');

  -- ranking: todo jogo vale, inclusive entre setores; cada time pontua no próprio setor
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _tm;
  ASSERT _r.jogos = 1 AND _r.pontos = 3 AND _r.gols_pro = 3 AND _r.fair_play = 4.75, 'ranking do mandante';
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _tv;
  ASSERT _r.jogos = 2 AND _r.vitorias = 1 AND _r.derrotas = 1 AND _r.pontos = 3, 'visitante soma jogo de outro setor';
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _tx;
  ASSERT _r.jogos = 1 AND _r.pontos = 0 AND _r.ranking_tipo = 'mandantes', 'misto no ranking de mandantes do Norte';

  -- W.O.: quem falta perde por 3x0 e leva -1 ponto
  UPDATE public.matches SET status = 'wo_visitor', checkin_em = NULL WHERE id = _j3;
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _tx;
  ASSERT _r.jogos = 2 AND _r.wo = 1 AND _r.pontos = -1 AND _r.gols_contra = 5, 'W.O. tira 1 ponto';

  -- cada modalidade tem o próprio ranking
  ASSERT NOT EXISTS (SELECT 1 FROM public.v2_ranking('norte', 2027::smallint) WHERE team_id = _t7), 'fut 7 fora do ranking de campo';
  SELECT * INTO _r FROM public.v2_ranking('norte', 2027::smallint, 'fut7') WHERE team_id = _t7;
  ASSERT _r.team_id = _t7 AND _r.jogos = 0 AND _r.ranking_tipo = 'mandantes', 'ranking de fut 7 do Norte';

  -- fundadores: sem limite de inscritos; fundador é quem entra até 28/02/2027
  -- (depois disso ninguém novo vira fundador). Não há contador de vagas.
  ASSERT (SELECT fundador FROM public.teams WHERE id = _tm) = (now() < timestamptz '2027-03-01 00:00:00-03'), 'mandante do Norte é fundador pela data';
  ASSERT (SELECT fundador FROM public.teams WHERE id = _t7) = (now() < timestamptz '2027-03-01 00:00:00-03'), 'fundador no fut 7';
  ASSERT NOT EXISTS (SELECT 1 FROM public.teams WHERE id IN (_tm, _tv, _tx, _t7) AND status = 'waitlist'), 'ninguém vai para fila de espera';

  -- lista de adversários por modalidade
  ASSERT EXISTS (SELECT 1 FROM public.v2_times_do_setor('norte', 'fut7') WHERE team_id = _t7), 'fut 7 na lista de fut 7';
  ASSERT NOT EXISTS (SELECT 1 FROM public.v2_times_do_setor('norte', 'fut7') WHERE team_id IN (_tm, _tv)), 'campo fora da lista de fut 7';
  ASSERT (SELECT count(*) FROM public.v2_times_do_setor('norte') WHERE team_id IN (_tm, _tv, _t7)) = 2, 'campo do Norte: mandante e visitante';

  RAISE NOTICE 'v2_regras: todos os testes passaram';
END $$;

-- visitante anônimo não acessa o painel, mas vê o ranking
SET LOCAL ROLE anon;
SELECT count(*) >= 0 AS ranking_publico FROM public.v2_ranking('norte', 2027::smallint);
RESET ROLE;
SELECT pg_temp.espera_erro('SET LOCAL ROLE anon; SELECT * FROM public.v2_meus_times()', 'permission denied');
RESET ROLE;

ROLLBACK;
