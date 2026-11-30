#!/usr/bin/env bash
# Check that this Codespace can reach the okf-memory-rs hub over MCP.
#
# Usage: scripts/hub-verify.sh   (or: pixi run hub-verify)
#
# Reads OKF_HUB_URL, OKF_HUB_TOKEN and OKF_HUB_BUNDLE (default demo) from the
# environment, the same values Copilot uses through .mcp.json. Each failed
# check prints the next thing to try. The token is never printed.
set -uo pipefail

GREEN="\033[0;32m"
RED="\033[0;31m"
BOLD="\033[1m"
RESET="\033[0m"

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
failed=0
ok()   { printf "%b  ✓ %s%b\n" "${GREEN}" "$*" "${RESET}"; }
fail() { printf "%b  ✗ %s%b\n" "${RED}" "$1" "${RESET}"; printf "    → %s\n" "$2"; failed=1; }

printf "%bokf-memory-rs hub check%b\n" "${BOLD}" "${RESET}"

url="${OKF_HUB_URL:-}"
url="${url%/}"
url="${url%/mcp}"
bundle="${OKF_HUB_BUNDLE:-demo}"
restart="Add it under GitHub Settings > Codespaces > Secrets for this repository, then restart the Codespace."

if [ -n "${url}" ]; then ok "OKF_HUB_URL is set: ${url}"; else fail "OKF_HUB_URL is not set" "${restart}"; fi
if [ -n "${OKF_HUB_TOKEN:-}" ]; then ok "OKF_HUB_TOKEN is set"; else fail "OKF_HUB_TOKEN is not set" "${restart}"; fi
ok "Bundle: ${bundle}"

if [ -f "${root}/.mcp.json" ]; then
  ok ".mcp.json exists (Copilot reads it)"
else
  fail ".mcp.json is missing" "Run: bash .devcontainer/write-mcp-config.sh"
fi

if [ "${failed}" -ne 0 ]; then
  printf "\n%bFix the items above, then run this check again.%b\n" "${RED}" "${RESET}"
  exit 1
fi

health="$(curl -fsS --max-time 10 "${url}/healthz" 2>&1)"
if [ "${health}" = "ok" ]; then
  ok "Hub is up (${url}/healthz)"
else
  fail "Hub did not answer ${url}/healthz" "Check the URL, or ask the presenter whether the hub is running. (${health})"
  printf "\n%bFix the items above, then run this check again.%b\n" "${RED}" "${RESET}"
  exit 1
fi

body="$(mktemp)"
trap 'rm -f "${body}"' EXIT
code="$(curl -sS --max-time 15 -o "${body}" -w '%{http_code}' "${url}/mcp" \
  -H "Authorization: Bearer ${OKF_HUB_TOKEN}" \
  -H "X-OKF-Bundle: ${bundle}" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' 2>/dev/null)"

case "${code}" in
  200)
    if grep -q '"okf_search"' "${body}"; then
      tools="$(grep -o '"name":"okf_[a-z_]*"' "${body}" | sed 's/"name":"//; s/"$//' | paste -sd ' ' -)"
      ok "Token accepted; MCP tools: ${tools}"
    else
      fail "Hub answered, but without the okf tools" "Check that OKF_HUB_URL points at an okf-hub, not another service."
    fi
    ;;
  401) fail "Hub rejected the token (401)" "Check OKF_HUB_TOKEN; ask the presenter for a new token if needed." ;;
  403) fail "Token has no access to bundle ${bundle} (403)" "Check OKF_HUB_BUNDLE, or ask the presenter for access." ;;
  000) fail "MCP request got no response" "Check the URL and your network, then run this check again." ;;
  *)   fail "MCP request failed (HTTP ${code})" "Check the URL; the hub answered: $(head -c 200 "${body}")" ;;
esac

if [ "${failed}" -ne 0 ]; then
  printf "\n%bFix the items above, then run this check again.%b\n" "${RED}" "${RESET}"
  exit 1
fi
printf "\n%bAll checks passed. Copilot Chat can use the okf-hub tools in Agent mode.%b\n" "${GREEN}${BOLD}" "${RESET}"
