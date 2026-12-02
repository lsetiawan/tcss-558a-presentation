#!/usr/bin/env bash
# Screenshot a deck and have Codex review the screenshots.
#
# Usage: scripts/visual-review.sh DECK [--slides=RANGE]
#   DECK          folder under presentations/
#   --slides=R    decktape slide range, e.g. 18 or 5-12 or 1-4,25 (default: all)
#
# Captures 1280x720 PNGs with decktape (in ?export mode, so every slide shows
# its finished state), writes the deck manifest beside them, then runs
# `codex exec` read-only with scripts/visual-review-prompt.md, the manifest and
# the images. Output: .presentation-build/review/DECK/<timestamp>/review.md
# (gitignored). Prints the report path.
set -euo pipefail

deck=""
slides=""
for arg in "$@"; do
  case "$arg" in
    --slides=*) slides="${arg#--slides=}" ;;
    -h|--help) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) echo "visual-review: unknown option: $arg" >&2; exit 2 ;;
    *) deck="$arg" ;;
  esac
done
[[ -n "$deck" ]] || { echo "visual-review: name a deck folder under presentations/" >&2; exit 2; }

root="$(git rev-parse --show-toplevel)"
dir="$root/presentations/$deck"
[[ -f "$dir/index.html" ]] || { echo "visual-review: no index.html in $dir" >&2; exit 1; }
command -v codex >/dev/null || { echo "visual-review: codex CLI not found" >&2; exit 1; }

out="$root/.presentation-build/review/$deck/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$out"

port="$(python -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')"
python -m http.server "$port" --bind 127.0.0.1 --directory "$dir" >/dev/null 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in $(seq 1 50); do
  python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:$port/')" 2>/dev/null && break
  sleep 0.1
done

chrome_args=()
if [[ -n "${CHROME_PATH:-}" ]]; then
  chrome_args=(--chrome-path "$CHROME_PATH")
elif [[ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]]; then
  chrome_args=(--chrome-path "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
fi
[[ ${#chrome_args[@]} -gt 0 ]] && export PUPPETEER_SKIP_DOWNLOAD=1

slide_args=()
[[ -n "$slides" ]] && slide_args=(--slides "$slides")

echo "visual-review: capturing $deck ${slides:+(slides $slides) }→ $out"
# decktape resolves both the PDF and the screenshot folder against the working
# directory (and mangles absolute paths), so run it from inside $out.
(cd "$out" && npm exec --yes --package=decktape@3.12.0 -- decktape reveal \
  --size 1280x720 --pause 1500 --load-pause 1500 \
  --screenshots --screenshots-directory . --screenshots-size 1280x720 \
  "${slide_args[@]}" "${chrome_args[@]}" \
  "http://127.0.0.1:$port/index.html?export" deck.pdf) >"$out/decktape.log" 2>&1

node "$root/scripts/check-deck.mjs" "$dir" --manifest >"$out/manifest.json"

shopt -s nullglob
images=("$out"/*.png)
[[ ${#images[@]} -gt 0 ]] || { echo "visual-review: no screenshots captured (see $out/decktape.log)" >&2; exit 1; }
image_args=()
for img in "${images[@]}"; do image_args+=(-i "$img"); done

prompt="$(cat "$root/scripts/visual-review-prompt.md")

## Screenshots

Files, in slide order: $(for img in "${images[@]}"; do printf '%s ' "$(basename "$img")"; done)

## Manifest (topic slides only; n = slide number)

$(cat "$out/manifest.json")"

echo "visual-review: asking Codex to review ${#images[@]} screenshot(s)"
codex exec --skip-git-repo-check -s read-only -C "$out" \
  -o "$out/review.md" "${image_args[@]}" -- "$prompt" </dev/null >"$out/codex.log" 2>&1

echo "visual-review: report → $out/review.md"
