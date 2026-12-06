#!/usr/bin/env sh
set -eu
PACK_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec node "$PACK_DIR/VALIDAR_C3A.mjs" "$@"
