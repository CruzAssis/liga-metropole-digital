# Liga Metrópole SP — app v2

Site e app da Liga Metrópole SP, reconstruídos do zero em Next.js. A temporada dura o ano todo: todo jogo entre
dois times da Liga vale ponto, inclusive entre setores, e cada setor (Norte, Sul, Leste, Oeste e Guarulhos) tem um
ranking de mandantes e um de visitantes. O plano completo está no doc "Liga Metrópole SP — Plano 2027".

O banco continua o mesmo Supabase do app antigo. A migration do v2 só acrescenta coisas; nada é apagado.

## O que já funciona nesta versão

| Parte | O que faz |
| --- | --- |
| Site público | Início com contador de vagas de Times Fundadores, rankings por setor (mandantes e visitantes), como funciona |
| Conta do diretor | Criar conta e entrar com e-mail e senha |
| Inscrição | O diretor inscreve o time; o tipo sai da resposta "em quantos fins de semana vocês têm campo" (mandante, misto ou visitante) |
| Marcar jogo | Convite para qualquer time aprovado, de qualquer setor; o outro diretor aceita ou recusa |
| Dia do jogo | Check-in com foto e localização, placar lançado pelo time da casa, confirmação ou contestação pelo visitante |
| Depois do jogo | Avaliação do adversário (reputação) e confirmação automática do placar em 48 h |

As regras ficam em dois lugares que dizem a mesma coisa: `lib/regras.ts` (com testes) e as funções `v2_*` do banco
(`supabase/migrations/20261216120000_v2_liga_ano_todo.sql`, testadas em `supabase/tests/v2_regras.sql`).

## Como colocar no ar

1. **Cópia de segurança do banco.** No Supabase, em Database → Backups, confira o backup do dia antes de mexer.
2. **Rodar a migration do v2.** No SQL Editor do Supabase, cole e rode
   `supabase/migrations/20261216120000_v2_liga_ano_todo.sql`. Ela pode ser rodada de novo sem estragar nada.
3. **Criar as competições de 2027**, uma por setor:

   ```sql
   INSERT INTO public.competitions (name, season, zona) VALUES
     ('Liga Metrópole Norte 2027', 2027, 'norte'),
     ('Liga Metrópole Sul 2027', 2027, 'sul'),
     ('Liga Metrópole Leste 2027', 2027, 'leste'),
     ('Liga Metrópole Oeste 2027', 2027, 'oeste'),
     ('Liga Metrópole Guarulhos 2027', 2027, 'guarulhos');
   ```

4. **Aprovar times** (até o painel da organização ficar pronto), logado como admin no SQL Editor:
   `select public.v2_aprovar_time('<id do time>', '<id da competição do setor>');`
   A função marca fundador automaticamente até 28/02/2027 e manda para a fila quando o ranking passa de 60 times.
5. **Vercel.** Esta branch traz `vercel.json` com `framework: nextjs`. O app lê as variáveis que o projeto já tem
   (`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`). Para a confirmação automática de placar, o projeto
   precisa de `SUPABASE_SERVICE_ROLE_KEY` e `CRON_SECRET`.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # e preencha
npm run dev                  # http://localhost:3000
npm test                     # regras da Liga
npm run build
```

## Estrutura

```
app/                  páginas (site público, /entrar e a área do time em /app)
app/api/cron/         rota chamada pela Vercel Cron
components/           cabeçalho, formulários
lib/regras.ts         regras da Liga (pontos, 8/16 classificados, chaveamento 1º x 8º)
lib/supabase/         clientes do Supabase (servidor, navegador e admin)
proxy.ts              renova a sessão e protege /app
supabase/migrations/  histórico do banco (78 do app antigo + v2)
supabase/tests/       teste das regras v2 direto no banco
tests/                testes de RLS do app antigo (rodam no CI de segurança)
```

## Próximos passos

1. Painel da organização: aprovar times, resolver disputas, central de jogos e fila.
2. Data livre: o mandante publica o horário vago (a tabela `open_slots` já existe).
3. Card automático do jogo para Instagram e WhatsApp.
4. Perfil do jogador, elenco e vitrine de talentos.
5. 2ª fase: chaveamento 1º x 8º gerado a partir do ranking (`lib/regras.ts` já calcula).
