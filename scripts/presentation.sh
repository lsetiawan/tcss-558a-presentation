#!/usr/bin/env bash
# Serve a Reveal.js deck from presentations/ or render it to PDF.
#
# Usage: scripts/presentation.sh serve DECK [--port=N] [--open]
#        scripts/presentation.sh pdf   DECK [--open]
#   DECK       folder under presentations/ (required)
#   --port=N   port for `serve` (default 8558; the next free port if taken)
#   --open     open the deck in a browser (serve) or the PDF afterwards (pdf)
#
# Copied from scripts/presentation.sh in the private course repo
# cdcore09/tcss-558a, with DECK made required.
#
# `serve` runs a static HTTP server on 127.0.0.1 until Ctrl-C. A server is
# needed because the deck loads its scripts and images over http://.
#
# `pdf` starts a throwaway server on a free port, prints the deck with
# decktape 3.12.0 at 1280x720 (the deck's canvas, and the size the
# uw-ssec/presentations workflow uses), then stops the server. Output goes
# to $PRESENTATION_BUILD_DIR (default .presentation-build/) as DECK.pdf.
# decktape uses a local Chrome when it finds one (or $CHROME_PATH) and
# otherwise the Chromium that puppeteer downloads on first run.
# Interactive slides are printed in their starting state, with every
# fragment shown.

set -euo pipefail

usage() { sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'; }

cmd="${1:-}"
[[ -z "$cmd" || "$cmd" == "-h" || "$cmd" == "--help" ]] && { usage; exit 0; }
shift

deck=""
port=8558
open_after=false
for arg in "$@"; do
  case "$arg" in
    --port=*) port="${arg#--port=}" ;;
    --open) open_after=true ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "presentation: unknown option: $arg" >&2; exit 2 ;;
    *) deck="$arg" ;;
  esac
done

root="$(git rev-parse --show-toplevel)"
if [[ -z "$deck" ]]; then
  echo "presentation: name a deck folder under presentations/" >&2
  ls -1 "$root/presentations" 2>/dev/null | sed "s/^/  /" >&2 || true
  exit 2
fi
dir="$root/presentations/$deck"
[[ -f "$dir/index.html" ]] || { echo "presentation: no index.html in $dir" >&2; exit 1; }

open_url() {
  if command -v open >/dev/null 2>&1; then open "$1"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$1"; fi
}

case "$cmd" in
  serve)
    # If the port is taken (often an earlier `serve` still running), use the
    # next free one instead of failing with "Address already in use".
    port_free() { python -c "import socket,sys; s=socket.socket(); s.bind(('127.0.0.1', int(sys.argv[1]))); s.close()" "$1" 2>/dev/null; }
    wanted="$port"
    for _ in $(seq 1 20); do port_free "$port" && break; port=$((port + 1)); done
    port_free "$port" || { echo "presentation: ports $wanted-$port are all in use" >&2; exit 1; }
    [[ "$port" != "$wanted" ]] && echo "presentation: port $wanted is in use (another server still running?); using $port"
    url="http://127.0.0.1:$port/"
    echo "presentation: serving $deck at $url  (S = speaker notes, F = fullscreen, Ctrl-C to stop)"
    $open_after && (sleep 1 && open_url "$url") &
    exec python -m http.server "$port" --bind 127.0.0.1 --directory "$dir"
    ;;

  pdf)
    out="${PRESENTATION_BUILD_DIR:-$root/.presentation-build}"
    mkdir -p "$out"
    pdf="$out/$deck.pdf"

    # Pick a free port so a running `serve` doesn't collide with this one.
    free_port="$(python -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')"
    python -m http.server "$free_port" --bind 127.0.0.1 --directory "$dir" >/dev/null 2>&1 &
    server=$!
    trap 'kill "$server" 2>/dev/null || true' EXIT

    # Wait for the server to answer (up to ~5 s).
    for _ in $(seq 1 50); do
      python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:$free_port/')" 2>/dev/null && break
      sleep 0.1
    done

    chrome_args=()
    if [[ -n "${CHROME_PATH:-}" ]]; then
      chrome_args=(--chrome-path "$CHROME_PATH")
    elif [[ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]]; then
      chrome_args=(--chrome-path "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    fi
    # Use the local Chrome when we have one instead of downloading Chromium.
    [[ ${#chrome_args[@]} -gt 0 ]] && export PUPPETEER_SKIP_DOWNLOAD=1

    echo "presentation: rendering $deck → $pdf"
    npm exec --yes --package=decktape@3.12.0 -- decktape reveal \
      --size 1280x720 --pause 1500 --load-pause 1500 \
      "${chrome_args[@]}" \
      "http://127.0.0.1:$free_port/index.html?export" "$pdf"

    echo "presentation: wrote $pdf ($(du -h "$pdf" | cut -f1))"
    $open_after && open_url "$pdf"
    ;;

  *)
    echo "presentation: unknown command: $cmd (use serve or pdf)" >&2
    exit 2
    ;;
esac
