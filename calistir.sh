#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ ! -x "$SCRIPT_DIR/cli/build/install/cli/bin/cli" ]; then
    "$SCRIPT_DIR/gradlew" -p "$SCRIPT_DIR" -q :cli:installDist >/dev/null 2>&1
fi
exec "$SCRIPT_DIR/cli/build/install/cli/bin/cli" "$1" "$2"
