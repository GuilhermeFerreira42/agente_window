#!/bin/sh
set -eu
exec node "$(dirname "$0")/VALIDAR_C3B.mjs" "$@"
