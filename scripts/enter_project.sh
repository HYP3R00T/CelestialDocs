#!/usr/bin/env bash
set -euo pipefail

cd "${MISE_PROJECT_ROOT:-$(git rev-parse --show-toplevel)}"

# Ensure Commitizen (cz) is available when uv is installed.
if command -v uv >/dev/null 2>&1 && ! command -v cz >/dev/null 2>&1; then
  uv tool install commitizen
  command -v cz >/dev/null 2>&1 || {
    echo "Failed to install commitizen" >&2
    exit 1
  }
fi

# Register the Git hooks listed in prek.toml. This is safe to repeat.
if command -v prek >/dev/null 2>&1; then
  prek install >/dev/null
fi
