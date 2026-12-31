# API do ranking

.NET 10 + Postgres 16, em docker-compose. Um top 10 por cenário, com a melhor marca de cada aparelho.

## Subir

```bash
cp .env.example .env    # preencha POSTGRES_PASSWORD e CORS_ORIGENS
docker compose up -d --build
curl http://localhost:6700/health
```

As tabelas são criadas sozinhas. O banco fica no volume `patas_postgres`; `docker compose down` não o apaga, `down -v` apaga.

## Colocar no ar

1. Aponte `api-patas.georgel.ca` para o servidor e ligue o proxy com HTTPS nele. O jogo abre em
   https, e o navegador bloqueia chamadas a uma API sem https.
   - nginx/Caddy na mesma máquina: encaminhe para `127.0.0.1:6700`.
   - Coolify: crie um recurso Docker Compose a partir do repositório, com a pasta `servidor` como base, e ponha o domínio
     no serviço `api`, porta 8080.
2. Em `CORS_ORIGENS`, liste os endereços de onde o jogo é aberto.
3. Publique o jogo de novo. O endereço da API fica em `RANKING_NO_AR`, no `js/ranking.js`.

## Endpoints

| | |
|---|---|
| `GET /ranking/{cenario}` | top 10 |
| `POST /ranking/{cenario}/partidas` | começa uma corrida, devolve `partida` |
| `POST /ranking/{cenario}` | envia `partida, jogador, apelido, bicho, metros` |
| `GET /health`, `/health/live` | com e sem o banco |

A API mede o tempo da corrida e recusa distâncias impossíveis para ele. Isso não impede quem simular uma corrida em tempo real.

## Manutenção

Apagar um apelido impróprio:

```bash
docker compose exec postgres psql -U patas -d patas -c "delete from recordes where apelido = 'fulano'"
```

Backup:

```bash
docker compose exec -T postgres pg_dump -U patas patas > backup.sql
```

Testes (sobem um banco separado e o apagam no fim): `./testes/rodar.sh`

Cenário ou bicho novo no jogo: inclua também em `Regras.cs`.
