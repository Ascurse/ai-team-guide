#!/usr/bin/env bash
# Полная проверка перед PR: её же запускают CI и хук Stop в облачной сессии.
# Работает из чистого клона на Ubuntu; сервисов сайту не нужно.
set -euo pipefail
cd "$(dirname "$0")/.."

step() { echo "== $*"; }

step "yarn install"
yarn install --frozen-lockfile --non-interactive --silent

step "yarn test"
yarn -s test

# Приёмочные тесты текущей облачной задачи; ACCEPTANCE задают в облачном окружении
if [ -n "${ACCEPTANCE:-}" ]; then
  step "приёмка: $ACCEPTANCE"
  node --test "test/acceptance/$ACCEPTANCE.test.mjs"
fi

step "yarn build"
yarn -s build

step "yarn offline"
yarn -s offline

# check:site и check:en читают dist/ и dist-offline/, поэтому идут после сборки
step "yarn check:site"
yarn -s check:site

step "yarn check:en"
yarn -s check:en

echo "== check.sh: всё прошло"
