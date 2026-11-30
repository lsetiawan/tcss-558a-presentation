#!/usr/bin/env bash
# Write .mcp.json (gitignored) so GitHub Copilot connects to the okf-memory-rs
# hub. Runs on every start, and from `pixi run hub-login`; non-fatal.
#
# The URL and token come from the OKF_HUB_URL / OKF_HUB_TOKEN Codespaces
# secrets, or from what `pixi run hub-login` saved (see scripts/hub-env.sh).
# - Token from a Codespaces secret: the Authorization header refers to
#   ${OKF_HUB_TOKEN}, which Copilot resolves from the container environment,
#   so the token is not written to disk.
# - Token from hub-login: a running VS Code server can't pick up a new
#   environment variable, so the header holds the token itself. The file is
#   gitignored and owner-only, and the token is a short code the presenter
#   revokes after the talk.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"
OUT="${REPO_ROOT}/.mcp.json"
# shellcheck source=../scripts/hub-env.sh
. "${REPO_ROOT}/scripts/hub-env.sh"

GREEN="\033[0;32m"
YELLOW="\033[0;33m"
BOLD="\033[1m"
RESET="\033[0m"

say()  { printf "%b\n==> [mcp-config] %s%b\n" "${BOLD}${GREEN}" "$*" "${RESET}"; }
warn() { printf "%b  !   [mcp-config] %s%b\n" "${YELLOW}" "$*" "${RESET}"; }

say "Writing .mcp.json for the okf-memory-rs hub"

load_hub_settings
url="${HUB_URL}"

if [ -z "${url}" ]; then
  warn "No hub URL yet, so Copilot has no hub to connect to."
  warn "Run: pixi run hub-login   (or set the OKF_HUB_URL Codespaces secret and restart)"
  exit 0
fi

case "${url}" in
  https://* | http://*) ;;
  *)
    warn "The hub URL must start with https:// (or http:// for a local hub); not writing .mcp.json."
    exit 0
    ;;
esac
# The URL is written into JSON unescaped, so refuse characters that need escaping.
case "${url}" in
  *[[:space:]\"\\]*)
    warn "The hub URL contains spaces, quotes or backslashes; not writing .mcp.json."
    exit 0
    ;;
esac

if [ "${HUB_TOKEN_SOURCE}" = "file" ]; then
  if ! hub_token_is_safe "${HUB_TOKEN}"; then
    warn "The saved code has unexpected characters; run pixi run hub-login again."
    exit 0
  fi
  auth="Bearer ${HUB_TOKEN}"
else
  auth="Bearer \${OKF_HUB_TOKEN}"
fi

umask 077
cat > "${OUT}" <<JSON
{
  "mcpServers": {
    "okf-hub": {
      "type": "http",
      "url": "${url}/mcp",
      "headers": {
        "Authorization": "${auth}",
        "X-OKF-Bundle": "\${OKF_HUB_BUNDLE:-demo}"
      },
      "tools": ["*"]
    }
  }
}
JSON
chmod 600 "${OUT}"

printf "      wrote %s (server okf-hub -> %s/mcp)\n" "${OUT#"${REPO_ROOT}"/}" "${url}"
case "${HUB_TOKEN_SOURCE}" in
  env) printf "      token: from the OKF_HUB_TOKEN Codespaces secret\n" ;;
  file) printf "      token: the code saved by pixi run hub-login\n" ;;
  *) warn "No code yet; the hub will answer 401. Run: pixi run hub-login" ;;
esac
