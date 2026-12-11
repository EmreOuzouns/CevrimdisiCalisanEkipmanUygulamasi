#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ ! -f "$SCRIPT_DIR/cli/dist/main.js" ]; then
    npm --prefix "$SCRIPT_DIR" run build >/dev/null 2>&1
fi
exec node "$SCRIPT_DIR/cli/dist/main.js" "$1" "$2"
