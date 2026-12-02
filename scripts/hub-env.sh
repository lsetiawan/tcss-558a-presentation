# Shared by the okf-memory-rs hub scripts; source it, don't run it.
#
# load_hub_settings sets:
#   HUB_URL           base URL, without a trailing / or /mcp
#   HUB_TOKEN         bearer token (the presentation code)
#   HUB_TOKEN_SOURCE  "env" (Codespaces secret), "file" (pixi run hub-login), or ""
#   HUB_BUNDLE        OKF_HUB_BUNDLE, default demo
#
# Codespaces secrets (OKF_HUB_URL, OKF_HUB_TOKEN) win. Otherwise the values
# come from the file hub-login writes, outside the repository. With neither,
# the URL falls back to the presentation's hub, so attendees only type a code.

HUB_SAVED_FILE="${XDG_CONFIG_HOME:-${HOME}/.config}/okf-hub/hub.env"
# The live demo hub, deployed from cdcore09/tcss-558a (infrastructure/aks-demo).
# A URL, not a secret: the presentation code is what grants access.
HUB_DEFAULT_URL="https://tcss558-okf-hub.uwssec.org"

hub_saved_value() {
  [ -f "${HUB_SAVED_FILE}" ] || return 0
  grep "^$1=" "${HUB_SAVED_FILE}" | tail -1 | cut -d= -f2-
}

hub_normalize_url() {
  local url="$1"
  url="${url%/}"
  url="${url%/mcp}"
  printf '%s' "${url}"
}

# The token ends up in a JSON string and an HTTP header, so allow only
# characters that need no escaping.
hub_token_is_safe() {
  case "$1" in
    "" | *[!A-Za-z0-9._~-]*) return 1 ;;
    *) return 0 ;;
  esac
}

load_hub_settings() {
  HUB_URL="${OKF_HUB_URL:-}"
  [ -n "${HUB_URL}" ] || HUB_URL="$(hub_saved_value OKF_HUB_URL)"
  [ -n "${HUB_URL}" ] || HUB_URL="${HUB_DEFAULT_URL}"
  HUB_URL="$(hub_normalize_url "${HUB_URL}")"

  if [ -n "${OKF_HUB_TOKEN:-}" ]; then
    HUB_TOKEN="${OKF_HUB_TOKEN}"
    HUB_TOKEN_SOURCE="env"
  else
    HUB_TOKEN="$(hub_saved_value OKF_HUB_TOKEN)"
    HUB_TOKEN_SOURCE="${HUB_TOKEN:+file}"
  fi

  HUB_BUNDLE="${OKF_HUB_BUNDLE:-demo}"
}

# Prints the HTTP status of an MCP tools/list call (000 if no response).
# The response body goes to the file named by $3.
hub_probe() {
  curl -sS --max-time 15 -o "$3" -w '%{http_code}' "$1/mcp" \
    -H "Authorization: Bearer $2" \
    -H "X-OKF-Bundle: ${HUB_BUNDLE}" \
    -H 'Content-Type: application/json' \
    -H 'Accept: application/json, text/event-stream' \
    -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' 2>/dev/null
}
