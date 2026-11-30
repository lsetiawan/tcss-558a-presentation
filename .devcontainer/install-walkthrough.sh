#!/usr/bin/env bash
# Build the walkthrough extension in .devcontainer/okf-hub-walkthrough into a
# .vsix (a zip with a manifest) using only the Python stdlib, then install it
# with `code --install-extension`. Runs at postAttach because that's when
# `code` exists. Adapted from uw-ssec/llmoxie-rse-sandbox.
#
# NON-FATAL: the demo works without the walkthrough (README covers it), so
# every failure logs and exits 0.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"
EXT_SRC="${SCRIPT_DIR}/okf-hub-walkthrough"
EXTENSION_ID="lsetiawan.okf-hub-walkthrough"

GREEN="\033[0;32m"
RED="\033[0;31m"
BOLD="\033[1m"
RESET="\033[0m"

say()  { printf "%b\n==> [walkthrough] %s%b\n" "${BOLD}${GREEN}" "$1" "${RESET}"; }
log()  { printf "      [walkthrough] %s\n" "$*"; }
warn() { printf "%b      [walkthrough] WARNING: %s%b\n" "${RED}" "$*" "${RESET}" >&2; }

bail() {
  warn "$*"
  warn "skipping walkthrough install; the README covers the same steps."
  exit 0
}

find_python() {
  if command -v python3 >/dev/null 2>&1; then
    command -v python3
    return 0
  fi
  if [ -x "${REPO_ROOT}/.pixi/envs/default/bin/python" ]; then
    printf '%s' "${REPO_ROOT}/.pixi/envs/default/bin/python"
    return 0
  fi
  return 1
}

find_code() {
  # The /usr/local/bin/code shim is unreliable in non-interactive postAttach
  # shells, so resolve the VS Code Server remote-cli directly, then fall back
  # to whatever `code` is on PATH.
  local candidate
  for candidate in \
    "${HOME}"/.vscode-server/bin/*/bin/remote-cli/code \
    "${HOME}"/.vscode-server-insiders/bin/*/bin/remote-cli/code \
    "${HOME}"/.vscode-remote/bin/*/bin/remote-cli/code \
    /vscode/vscode-server/bin/*/bin/remote-cli/code \
    /vscode/vscode-server/bin/linux-*/*/bin/remote-cli/code; do
    if [ -x "${candidate}" ]; then
      printf '%s\n' "${candidate}"
      return 0
    fi
  done
  if command -v code >/dev/null 2>&1; then
    command -v code
    return 0
  fi
  return 1
}

main() {
  say "Installing the okf-memory-rs hub walkthrough extension"

  CODE_BIN="$(find_code)" || bail "no usable 'code' CLI found"
  log "using VS Code CLI: ${CODE_BIN}"
  PY="$(find_python)" || bail "no python available to build the .vsix"

  # Re-install only when the in-repo extension version changes.
  EXT_VERSION="$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' "${EXT_SRC}/package.json" | head -1)"
  if "${CODE_BIN}" --list-extensions --show-versions 2>/dev/null | grep -qix "${EXTENSION_ID}@${EXT_VERSION}"; then
    log "already installed: ${EXTENSION_ID}@${EXT_VERSION}"
    exit 0
  fi

  STAGE="$(mktemp -d)"
  trap 'rm -rf "${STAGE}"' EXIT

  log "staging .vsix layout"
  mkdir -p "${STAGE}/extension/media"
  cp "${EXT_SRC}/extension.vsixmanifest" "${STAGE}/extension.vsixmanifest"
  cp "${EXT_SRC}/[Content_Types].xml" "${STAGE}/[Content_Types].xml"
  cp "${EXT_SRC}/package.json" "${EXT_SRC}/extension.js" "${EXT_SRC}/README.md" "${STAGE}/extension/"
  cp "${EXT_SRC}/media/"*.md "${STAGE}/extension/media/"

  VSIX_PATH="${STAGE}/okf-hub-walkthrough.vsix"
  log "building ${VSIX_PATH##*/} with python zipfile"
  (
    cd "${STAGE}"
    "${PY}" - "${VSIX_PATH}" <<'PYEOF'
import os
import sys
import zipfile

out = sys.argv[1]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
    for root, _dirs, files in os.walk("."):
        for name in files:
            path = os.path.join(root, name)
            if os.path.realpath(path) == os.path.realpath(out):
                continue
            zf.write(path, os.path.relpath(path, "."))
PYEOF
  ) || bail ".vsix build failed"

  log "installing via 'code --install-extension'"
  "${CODE_BIN}" --install-extension "${VSIX_PATH}" || bail "code --install-extension failed"

  if "${CODE_BIN}" --list-extensions 2>/dev/null | grep -qix "${EXTENSION_ID}"; then
    log "installed and registered: ${EXTENSION_ID}"
  else
    warn "installed but not yet listed; it should appear after the window reloads."
  fi

  say "walkthrough ready (reopen it via Help > Welcome > okf-memory-rs Hub Demo)"
}

main
