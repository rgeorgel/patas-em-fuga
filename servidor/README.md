# API do ranking

.NET 10 + Postgres, em docker-compose. Um top 10 por cenário, com a melhor marca de cada aparelho.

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
| `GET /health`, `/health/live` | com e sem o banco |

A API mede o tempo da corrida e recusa distâncias impossíveis para ele. Isso não impede quem simular uma corrida em tempo real.

## Manutenção

Apagar um apelido impróprio, no terminal do Postgres:

```sql
delete from recordes where apelido = 'fulano';
```

O backup é o do próprio Postgres no Coolify.

Testes (sobem um banco separado e o apagam no fim): `./testes/rodar.sh`

Cenário ou bicho novo no jogo: inclua também em `Regras.cs`.
