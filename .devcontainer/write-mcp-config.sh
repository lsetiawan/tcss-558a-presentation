#!/usr/bin/env bash
# Write .mcp.json (gitignored) so GitHub Copilot connects to the okf-memory-rs
# hub named by the OKF_HUB_URL Codespaces secret.
#
# The file holds the URL only. The Authorization header refers to
# ${OKF_HUB_TOKEN}, which Copilot resolves from the container environment, so
# the token is never written to disk. Runs on every start; non-fatal.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"
OUT="${REPO_ROOT}/.mcp.json"

GREEN="\033[0;32m"
YELLOW="\033[0;33m"
BOLD="\033[1m"
RESET="\033[0m"

say()  { printf "%b\n==> [mcp-config] %s%b\n" "${BOLD}${GREEN}" "$*" "${RESET}"; }
warn() { printf "%b  !   [mcp-config] %s%b\n" "${YELLOW}" "$*" "${RESET}"; }

say "Writing .mcp.json for the okf-memory-rs hub"

url="${OKF_HUB_URL:-}"
if [ -z "${url}" ]; then
  warn "OKF_HUB_URL is not set, so Copilot has no hub to connect to."
  warn "Add the OKF_HUB_URL and OKF_HUB_TOKEN Codespaces secrets, then restart the Codespace."
  exit 0
fi

# Accept the base URL with or without a trailing slash or /mcp.
url="${url%/}"
url="${url%/mcp}"

case "${url}" in
  https://* | http://*) ;;
  *)
    warn "OKF_HUB_URL must start with https:// (or http:// for a local hub); not writing .mcp.json."
    exit 0
    ;;
esac
# The URL is written into JSON unescaped, so refuse characters that need escaping.
case "${url}" in
  *[[:space:]\"\\]*)
    warn "OKF_HUB_URL contains spaces, quotes or backslashes; not writing .mcp.json."
    exit 0
    ;;
esac

cat > "${OUT}" <<JSON
{
  "mcpServers": {
    "okf-hub": {
      "type": "http",
      "url": "${url}/mcp",
      "headers": {
        "Authorization": "Bearer \${OKF_HUB_TOKEN}",
        "X-OKF-Bundle": "\${OKF_HUB_BUNDLE:-demo}"
      },
      "tools": ["*"]
    }
  }
}
JSON

printf "      wrote %s (server okf-hub -> %s/mcp)\n" "${OUT#"${REPO_ROOT}"/}" "${url}"
if [ -z "${OKF_HUB_TOKEN:-}" ]; then
  warn "OKF_HUB_TOKEN is not set; the hub will answer 401 until it is."
fi
