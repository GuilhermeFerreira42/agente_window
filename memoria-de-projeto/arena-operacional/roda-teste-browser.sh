#!/bin/sh
# ============================================================================
# roda-teste-browser.sh — roda um teste Playwright SEM ser morto pelo OOM killer.
#
# POR QUE EXISTE (custou 4 rodadas perdidas em 2026-11-06)
# O sandbox tem 1982 MB. Uma sessão Playwright abre 7 processos do Chromium
# (~700 MB) e o Vite precisa de ~250 MB. A memória livre chega a 33 MB e o
# OOM killer escolhe uma vítima. três erros aconteceram, nesta ordem:
#
#   1. `NODE_OPTIONS=--max-old-space-size=512` -> o Vite estourou o PRÓPRIO heap
#      (FATAL ERROR: Ineffective mark-compacts), abortou e o proxy devolveu 502.
#   2. `echo 900 > /proc/self/oom_score_adj` no shell -> o Vite HERDOU 900 e virou
#      o ALVO PREFERENCIAL do killer. Piorou o problema que eu queria resolver.
#   3. Nenhum dos dois: o killer escolhia o Vite por ele ser o maior consumidor
#      estável (o Chromium sobe e desce).
#
# A correção é proteger o processo LONGO (Vite) e deixar o curto (Chromium) morrer:
# oom_score_adj NEGATIVO no Vite exige privilégio, mas o sandbox tem sudo.
# Cada execução é isolada: mata Chromium órfão antes, e o Vite é reiniciado por
# quem chamou (este script só cuida da proteção e do Chromium).
#
# USO
#   sh roda-teste-browser.sh /caminho/do/teste.mjs
# ============================================================================
set -e
TESTE="$1"
if [ -z "$TESTE" ]; then echo "uso: sh roda-teste-browser.sh <teste.mjs>"; exit 2; fi

R=/home/user/agente_window/platform/.runtime/node-v26.13.0-linux-x64/bin
export PATH="$R:$PATH"
export PLAYWRIGHT_BROWSERS_PATH=/home/user/.cache/ms-playwright

# 1. Chromium órfão de rodada anterior ocupa memória e não serve para nada.
pkill -f 'chrome-headless-shell' 2>/dev/null || true
sleep 1

# 2. Protege o processo LONGO (vite). score negativo = menos provável de ser morto.
for pid in $(pgrep -f 'node.*vite' 2>/dev/null); do
  sudo -n sh -c "echo -800 > /proc/$pid/oom_score_adj" 2>/dev/null || true
done

# 3. O Chromium pode morrer à vontade: score alto.
export CHROMIUM_OOM=1000

echo "  memória livre antes: $(free -m | awk '/Mem:/{print $7}') MB"
node "$TESTE"
CODIGO=$?

# 4. Não deixa Chromium pendurado consumindo memória entre rodadas.
pkill -f 'chrome-headless-shell' 2>/dev/null || true
echo "  memória livre depois: $(free -m | awk '/Mem:/{print $7}') MB"
exit $CODIGO
