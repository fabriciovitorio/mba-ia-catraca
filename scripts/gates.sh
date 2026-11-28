#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

diretorio_temporario=$(mktemp -d)
export COMPOSE_PROJECT_NAME=catraca-gates-$(basename "$diretorio_temporario" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9')
limpar() {
  codigo=$?
  trap - EXIT
  docker compose down --volumes --remove-orphans || codigo=1
  imagem="catraca-app:$COMPOSE_PROJECT_NAME"
  if docker image inspect "$imagem" >/dev/null 2>&1; then
    docker image rm "$imagem" || codigo=1
  fi
  rmdir "$diretorio_temporario" || codigo=1
  exit "$codigo"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

docker compose build app
docker compose up --detach --wait --wait-timeout 60 db
docker compose run --rm --no-deps app sh -ec 'npm run lint && npm run build && npm test'
