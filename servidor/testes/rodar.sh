#!/bin/sh
# Sobe a API e um banco vazio só para os testes (projeto "patas-teste"), testa e apaga os dois.
cd "$(dirname "$0")/.." || exit 1
export POSTGRES_PASSWORD=teste API_PORT=6799 MAILPIT_PORT=6798 API_BIND=127.0.0.1 CORS_ORIGENS=https://patas.surge.sh,http://127.0.0.1:8123 LIMITE_POR_MINUTO=120
export COMPOSE_FILE=docker-compose-local.yml
# Conta de serviço de mentira; o "Google" dos testes roda dentro de api.test.js.
export GOOGLE_API=http://host.docker.internal:6797 GOOGLE_TOKEN=http://host.docker.internal:6797/token
GOOGLE_CONTA=$(node -e 'const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }); console.log(Buffer.from(JSON.stringify({ client_email: "teste@teste", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) })).toString("base64"))') || exit 1
export GOOGLE_CONTA
trap 'docker compose -p patas-teste down -v >/dev/null 2>&1' EXIT
docker compose -p patas-teste up -d --build --wait || { docker compose -p patas-teste logs api; exit 1; }
API_URL=http://127.0.0.1:6799 MAILPIT_URL=http://127.0.0.1:6798 node --test testes/api.test.js
