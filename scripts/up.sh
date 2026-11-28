#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
docker compose build app
docker compose up --detach --wait --wait-timeout 90
