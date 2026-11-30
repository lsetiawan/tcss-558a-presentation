#!/usr/bin/env bash
# Check that this Codespace can reach the okf-memory-rs hub over MCP.
#
# Usage: scripts/hub-verify.sh   (or: pixi run hub-verify)
#
# Uses the same URL, code and bundle as Copilot's .mcp.json: the
# OKF_HUB_URL / OKF_HUB_TOKEN / OKF_HUB_BUNDLE Codespaces secrets, or what
# `pixi run hub-login` saved. Each failed check prints the next thing to try.
# The code is never printed.
set -uo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=hub-env.sh
. "${root}/scripts/hub-env.sh"

GREEN="\033[0;32m"
RED="\033[0;31m"
BOLD="\033[1m"
RESET="\033[0m"

failed=0
ok()   { printf "%b  ✓ %s%b\n" "${GREEN}" "$*" "${RESET}"; }
fail() { printf "%b  ✗ %s%b\n" "${RED}" "$1" "${RESET}"; printf "    → %s\n" "$2"; failed=1; }
stop() {
  printf "\n%bFix the items above, then run this check again.%b\n" "${RED}" "${RESET}"
  exit 1
}

printf "%bokf-memory-rs hub check%b\n" "${BOLD}" "${RESET}"

load_hub_settings
url="${HUB_URL}"
login="Run: pixi run hub-login"

if [ -n "${url}" ]; then ok "Hub URL: ${url}"; else fail "No hub URL" "${login}"; fi
case "${HUB_TOKEN_SOURCE}" in
  env)  ok "Code: from the OKF_HUB_TOKEN Codespaces secret" ;;
  file) ok "Code: saved by pixi run hub-login" ;;
  *)    fail "No presentation code" "${login}" ;;
esac
ok "Bundle: ${HUB_BUNDLE}"

if [ -f "${root}/.mcp.json" ]; then
  ok ".mcp.json exists (Copilot reads it)"
else
  fail ".mcp.json is missing" "${login}"
fi

[ "${failed}" -eq 0 ] || stop

health="$(curl -fsS --max-time 10 "${url}/healthz" 2>&1)"
if [ "${health}" = "ok" ]; then
  ok "Hub is up (${url}/healthz)"
else
  fail "Hub did not answer ${url}/healthz" "Check the URL, or ask the presenter whether the hub is running. (${health})"
  stop
fi

body="$(mktemp)"
trap 'rm -f "${body}"' EXIT
code="$(hub_probe "${url}" "${HUB_TOKEN}" "${body}")"

case "${code}" in
  200)
    if grep -q '"okf_search"' "${body}"; then
      tools="$(grep -o '"name":"okf_[a-z_]*"' "${body}" | sed 's/"name":"//; s/"$//' | paste -sd ' ' -)"
      ok "Code accepted; MCP tools: ${tools}"
    else
      fail "Hub answered, but without the okf tools" "Check that the URL points at an okf-hub, not another service."
    fi
    ;;
  401) fail "Hub rejected the code (401)" "${login} and enter the code again." ;;
  403) fail "No access to bundle ${HUB_BUNDLE} (403)" "Check OKF_HUB_BUNDLE, or ask the presenter for access." ;;
  000) fail "MCP request got no response" "Check the URL and your network, then run this check again." ;;
  *)   fail "MCP request failed (HTTP ${code})" "Check the URL; the hub answered: $(head -c 200 "${body}")" ;;
esac

[ "${failed}" -eq 0 ] || stop
printf "\n%bAll checks passed. Copilot Chat can use the okf-hub tools in Agent mode.%b\n" "${GREEN}${BOLD}" "${RESET}"
