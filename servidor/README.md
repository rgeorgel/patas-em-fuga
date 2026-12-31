# API do ranking e das contas

.NET 10 + Postgres, em docker-compose. Um top 10 por cenário, com a melhor marca de cada jogador, e contas que guardam petiscos, itens da loja e recordes.

## Rodar aqui

Sobe a API com um Postgres só dela, em `localhost:6700`:

```bash
cp .env.example .env    # preencha POSTGRES_PASSWORD
docker compose -f docker-compose-local.yml up -d --build
curl http://localhost:6700/health
```

O banco fica no volume `patas_postgres`; `down` não o apaga, `down -v` apaga.

## Colocar no ar (Coolify)

O `docker-compose.yml` tem a API e o jogo; o Postgres (13 ou mais novo) é um recurso separado. As tabelas são criadas sozinhas.

1. Crie o recurso pelo repositório, com Build Pack **Docker Compose** e Base Directory `/servidor`.
2. Ligue **Connect To Predefined Network**, para a API alcançar o banco pela rede interna.
3. Em `DB_CONNECTION_STRING`, ponha a URL **interna** do Postgres.
4. No serviço `api`, ponha o domínio `https://api-patas.georgel.ca:8080` (8080 é a porta do contêiner).
5. No serviço `jogo`, ponha o domínio `https://patas.georgel.ca:80`.

Cada push na `main` atualiza os dois.

`CORS_ORIGENS` lista os endereços de onde o jogo é aberto. O endereço da API fica em `RANKING_NO_AR`, no `js/ranking.js`.

## Endpoints

| | |
|---|---|
| `GET /ranking/{cenario}` | top 10 |
| `POST /ranking/{cenario}/partidas` | começa uma corrida, devolve `partida` |
| `POST /ranking/{cenario}` | envia `partida, jogador, apelido, bicho, metros` |
| `POST /conta/criar` | `nome, email, senha`; devolve o `token` da sessão |
| `POST /conta/entrar` | `quem` (usuário ou email) e `senha`; devolve o `token` |
| `POST /conta/esqueci` | `email`; manda o código |
| `POST /conta/nova-senha` | `email, codigo, senha`; troca a senha e devolve o `token` |
| `POST /conta/progresso` | com `Authorization: Bearer`; junta o progresso do aparelho e devolve o da conta |
| `POST /conta/sair` | encerra a sessão |
| `GET /health`, `/health/live` | com e sem o banco |

A API mede o tempo da corrida e recusa distâncias impossíveis para ele. Isso não impede quem simular uma corrida em tempo real.

## Contas

- Da senha fica só o hash (PBKDF2, SHA-512, 210 mil voltas); do token da sessão, também só o hash. A sessão vence após 180 dias sem uso.
- Criar conta e entrar: 10 por minuto por IP, e 10 tentativas a cada 5 minutos por conta.
- O saldo não é guardado: é o que cada aparelho ganhou menos o preço pago nos itens. A conta está em `js/conta.js`.
- Os petiscos são informados pelo jogo, então quem mexer no navegador consegue inventá-los. Eles não valem nada fora da loja.
- Esqueci a senha: a API manda por email um código de 8 números, que vale 15 minutos e 5 tentativas. Trocar a senha encerra as outras sessões.

### Ligar o envio de email

No Coolify, em Environment Variables, preencha `SMTP_SENHA` (chave de API do Resend) e `EMAIL_DE` (por exemplo `Patas em Fuga <jogo@georgel.ca>`), e faça o redeploy.
O domínio de `EMAIL_DE` precisa estar verificado no Resend. Outro serviço: mude também `SMTP_HOST`, `SMTP_PORTA` e `SMTP_USUARIO`.
Sem isso, o jogo avisa que a troca por email não está ligada. Falhas de envio aparecem no log da `api`.
Aqui na máquina os emails caem no Mailpit, em `http://localhost:6701`.

## Manutenção

Apagar uma conta e tudo o que é dela, a pedido do jogador:

```sql
delete from recordes where jogador = (select jogador from contas where email = 'fulano@exemplo.com');
delete from contas where email = 'fulano@exemplo.com';
```

Apagar um apelido impróprio, no terminal do Postgres:

```sql
delete from recordes where apelido = 'fulano';
```

O backup é o do próprio Postgres no Coolify.

Testes (sobem um banco separado e o apagam no fim): `./testes/rodar.sh`

Cenário ou bicho novo no jogo: inclua também em `Regras.cs`.
