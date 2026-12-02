#!/usr/bin/env bash
# Ask for the presentation code (and the hub URL if none is set), check them
# against the hub, save them outside the repository, and point Copilot at the
# hub by rewriting .mcp.json.
#
# Usage: scripts/hub-login.sh   (or: pixi run hub-login)
set -uo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=hub-env.sh
. "${root}/scripts/hub-env.sh"

GREEN="\033[0;32m"
RED="\033[0;31m"
YELLOW="\033[0;33m"
BOLD="\033[1m"
RESET="\033[0m"

printf "%bokf-memory-rs hub login%b\n" "${BOLD}" "${RESET}"

load_hub_settings
if [ "${HUB_TOKEN_SOURCE}" = "env" ]; then
  # Nothing to enter: the secret already supplies the code. Make sure Copilot
  # has .mcp.json, then point at the check instead of failing the step.
  printf "%b  ✓ Code: from the OKF_HUB_TOKEN Codespaces secret, so there is nothing to enter.%b\n" "${GREEN}" "${RESET}"
  printf "%b  ! To use a different code, update or delete that secret and restart.%b\n" "${YELLOW}" "${RESET}"
  bash "${root}/.devcontainer/write-mcp-config.sh" >/dev/null || true
  if [ -f "${root}/.mcp.json" ]; then
    printf "%b  ✓ .mcp.json points at %s%b\n" "${GREEN}" "${HUB_URL}" "${RESET}"
  fi
  printf "\n%bNext:%b run %bpixi run hub-verify%b, then continue the walkthrough.\n" "${BOLD}" "${RESET}" "${BOLD}" "${RESET}"
  exit 0
fi

url="${HUB_URL}"
if [ -z "${url}" ]; then
  read -r -p "Hub URL (from the presenter): " url
  url="$(hub_normalize_url "${url}")"
fi
case "${url}" in
  https://* | http://*) ;;
  *) printf "%b  ✗ The hub URL must start with https://%b\n" "${RED}" "${RESET}"; exit 1 ;;
esac
case "${url}" in
  *[[:space:]\"\\]*) printf "%b  ✗ The hub URL contains spaces, quotes or backslashes%b\n" "${RED}" "${RESET}"; exit 1 ;;
esac

body="$(mktemp)"
trap 'rm -f "${body}"' EXIT

for attempt in 1 2 3; do
  read -r -s -p "Presentation code: " code
  printf "\n"
  code="$(printf '%s' "${code}" | tr -d '[:space:]')"
  if ! hub_token_is_safe "${code}"; then
    printf "%b  ✗ Use only letters, digits, and . _ ~ -%b\n" "${RED}" "${RESET}"
    continue
  fi
  status="$(hub_probe "${url}" "${code}" "${body}")"
  case "${status}" in
    200) break ;;
    401) printf "%b  ✗ The hub didn't accept that code. Check it with the presenter (attempt %s of 3).%b\n" "${RED}" "${attempt}" "${RESET}" ;;
    000) printf "%b  ✗ No response from %s. Check the URL and your network.%b\n" "${RED}" "${url}" "${RESET}"; exit 1 ;;
    *)   printf "%b  ✗ The hub answered HTTP %s.%b\n" "${RED}" "${status}" "${RESET}"; exit 1 ;;
  esac
  code=""
done
if [ -z "${code}" ]; then
  exit 1
fi
printf "%b  ✓ Code accepted%b\n" "${GREEN}" "${RESET}"

mkdir -p "$(dirname -- "${HUB_SAVED_FILE}")"
chmod 700 "$(dirname -- "${HUB_SAVED_FILE}")"
(
  umask 077
  printf 'OKF_HUB_URL=%s\nOKF_HUB_TOKEN=%s\n' "${url}" "${code}" > "${HUB_SAVED_FILE}"
)
printf "%b  ✓ Saved to %s%b\n" "${GREEN}" "${HUB_SAVED_FILE}" "${RESET}"

bash "${root}/.devcontainer/write-mcp-config.sh" >/dev/null || true
if [ -f "${root}/.mcp.json" ]; then
  printf "%b  ✓ Updated .mcp.json%b\n" "${GREEN}" "${RESET}"
fi

printf "\n%bNext:%b in VS Code, run %bMCP: List Servers%b, pick okf-hub, and choose\n" "${BOLD}" "${RESET}" "${BOLD}" "${RESET}"
printf "Start (or Restart if it was already running). Then continue the walkthrough.\n"
