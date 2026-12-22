# Liga Metrópole SP — app v2

Site e app da Liga Metrópole SP, reconstruídos do zero em Next.js. A temporada dura o ano todo: todo jogo entre
dois times da Liga na mesma modalidade vale ponto, inclusive entre setores. Cada setor (Norte, Sul, Leste, Oeste e
Guarulhos) tem um ranking de mandantes e um de visitantes em cada modalidade: campo (futebol de 11), fut 7 (society) e
salão (futsal). Em 2027, cada time paga R$ 99 por mês, e quem entra até 28/02 não paga inscrição. O plano completo
está no doc "Liga Metrópole SP — Plano 2027".

**Foco de 2027: times de campo da Zona Norte.** Só o Setor Norte e só a modalidade campo recebem inscrição; o resto vai
para a lista de interesse. Para abrir outro setor, mude `inscricoesAbertas` em `lib/setores.ts`; para abrir fut 7 ou
salão, mude em `lib/modalidades.ts` e revise os textos da página inicial, que falam só de campo.

O banco é o mesmo Supabase do app antigo, com os dados preservados. O app não lê nem grava tabela direto: tudo passa
pelas funções `v2_*`, que conferem quem está pedindo.

## O que já funciona

| Parte | O que faz |
| --- | --- |
| Site público | Início com preço, prazo dos Times Fundadores e dúvidas; rankings por setor e modalidade (mandantes e visitantes); termos e privacidade |
| Conta | Diretor, jogador ou torcedor, com e-mail e senha. O botão do Google aparece sozinho quando o provedor é ligado no Supabase, menos dentro do navegador do Instagram e de outros aplicativos, onde o Google recusa o login |
| Inscrição | O diretor deixa o WhatsApp e diz com que frequência o time tem campo; o tipo sai dessa resposta (mandante, misto ou visitante). Um time por diretor em cada modalidade. Inscrição recusada mostra o motivo e pode ser refeita |
| Organização | Painel em `/app/organizacao`: aprovar e recusar times, falar com cada diretor no WhatsApp, decidir placar em disputa, lançar W.O., cancelar jogo e corrigir resultado recente |
| Elenco | O diretor manda um link pelo WhatsApp (`/app/jogador?codigo=…`). Quem não tem conta cai em "Criar conta", já como jogador, e volta para o elenco com o código preenchido. Confirmação de presença por jogo |
| Marcar jogo | Convite para qualquer time aprovado da mesma modalidade, de qualquer setor, com mensagem pronta para o WhatsApp do outro diretor. Jogo marcado só cai quando os dois concordam |
| Dia do jogo | Check-in com foto e localização, placar lançado pelo time da casa, confirmação ou contestação pelo visitante |
| Depois do jogo | Avaliação do adversário (reputação), craque do jogo por voto e confirmação automática do placar em 48 h |

O ranking conta só os jogos da 1ª fase (em 2027, de 07/03 a 31/10). Fora desse período, o jogo é amistoso: fica
registrado, mas não vale ponto. As datas ficam em `competitions.starts_at` e `competitions.primeira_fase_ate`.

As regras ficam em dois lugares que dizem a mesma coisa: `lib/regras.ts` (com testes) e as funções `v2_*` do banco
(`supabase/migrations/`, testadas em `supabase/tests/`).

## Como colocar no ar

1. **Cópia de segurança do banco.** No plano gratuito o Supabase não faz backup automático: antes de mexer, exporte
   com `supabase db dump`. No plano pago, confira o backup do dia em Database → Backups.
2. **Banco primeiro, app depois.** Aplique as migrations novas de `supabase/migrations/` na ordem do nome e só então
   publique o app: as telas novas chamam funções que precisam existir no banco.
3. **Competições da temporada**, uma por setor e modalidade (15 no total). As de 2027 já existem; para outra temporada,
   troque o ano e as datas:

   ```sql
   INSERT INTO public.competitions (name, season, zona, modalidade, monthly_fee_brl, starts_at, primeira_fase_ate)
   SELECT format('Liga Metrópole %s %s 2027', s.nome, m.nome), 2027, s.zona::public.zona_enum,
          m.slug::public.modalidade_enum, 99, '2027-03-07', '2027-10-31'
     FROM (VALUES ('Norte', 'norte'), ('Sul', 'sul'), ('Leste', 'leste'),
                  ('Oeste', 'oeste'), ('Guarulhos', 'guarulhos')) AS s (nome, zona)
    CROSS JOIN (VALUES ('Campo', 'campo'), ('Fut 7', 'fut7'), ('Salão', 'salao')) AS m (nome, slug);
   ```

4. **Quem é da organização.** Quem tem a função `admin` em `user_roles` vê o painel ao entrar no app. Para incluir
   outra pessoa, ela cria a conta e você roda no SQL Editor, com o e-mail dela:
   `insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = '...';`
5. **Vercel.** O app lê `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (ou as versões `NEXT_PUBLIC_`). Opcionais:
   `NEXT_PUBLIC_SITE_URL` (domínio próprio) e `NEXT_PUBLIC_WHATSAPP_LIGA` (número da Liga, só dígitos, com 55 e DDD). A
   confirmação automática de placar roda no próprio banco, de hora em hora; a rota `/api/cron/autoconfirmar` é a
   reserva diária e precisa de `SUPABASE_SERVICE_ROLE_KEY` e `CRON_SECRET`.
6. **E-mail de senha.** O link de "esqueci a senha" sai pelo Supabase, e o envio padrão dele é só para teste.
   Configure um SMTP próprio em Authentication → Emails antes de divulgar.

7. **Entrar com o Google.** No Google Cloud (a conta precisa ter verificação em duas etapas), crie um projeto, preencha
   a tela de consentimento e crie um cliente OAuth do tipo "Aplicativo da Web" com o redirecionamento
   `https://<projeto>.supabase.co/auth/v1/callback` (o endereço completo aparece na tela do Google, no Supabase). Cole o ID
   e a chave secreta em Authentication → Sign In / Providers → Google. O botão aparece no site em até 5 minutos.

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
app/                  páginas: site público, /entrar e a área logada em /app
app/app/organizacao/  painel da organização
app/api/cron/         reserva diária da confirmação de placar
components/           cabeçalho, formulários, botão do WhatsApp
lib/regras.ts         regras da Liga (pontos, 8/16 classificados, chaveamento 1º x 8º, mensalidade)
lib/organizacao.ts    o que espera a organização e o texto de cada aviso
lib/contato.ts        WhatsApp, Instagram e endereço do site
lib/supabase/         clientes do Supabase (servidor, navegador e admin)
proxy.ts              renova a sessão e protege /app
supabase/migrations/  histórico do banco (app antigo + v2)
supabase/tests/       testes das regras e das permissões, direto no banco (nunca em produção: criam dados e desfazem)
scripts/              conferência de segurança do banco (só lê, pode rodar em produção)
```

## Próximos passos

1. Súmula: gols, assistências e cartões por jogador.
2. Cobrança da mensalidade por Pix (a tabela `pagamentos` já existe) e aviso de atraso.
3. Data livre: o mandante publica o horário vago (a tabela `open_slots` já existe).
4. Card automático do jogo para Instagram e WhatsApp.
5. 2ª fase: chaveamento 1º x 8º gerado a partir do ranking (`lib/regras.ts` já calcula).
