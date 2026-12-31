#!/bin/sh
# Sobe a API e um banco vazio só para os testes (projeto "patas-teste"), testa e apaga os dois.
cd "$(dirname "$0")/.." || exit 1
export POSTGRES_PASSWORD=teste API_PORT=6799 MAILPIT_PORT=6798 API_BIND=127.0.0.1 CORS_ORIGENS=https://patas.surge.sh,http://127.0.0.1:8123 LIMITE_POR_MINUTO=120
export COMPOSE_FILE=docker-compose-local.yml
trap 'docker compose -p patas-teste down -v >/dev/null 2>&1' EXIT
docker compose -p patas-teste up -d --build --wait || { docker compose -p patas-teste logs api; exit 1; }
API_URL=http://127.0.0.1:6799 MAILPIT_URL=http://127.0.0.1:6798 node --test testes/api.test.js
