# Concept-Map Deck Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `presentations/okf-memory-rs-concepts/`, a Reveal.js deck that
walks TCSS 558 lectures 1–6 topic by topic (concept → options → what we use and
why), with Don's animated lab scenes for the concept beats and one Excalidraw
architecture diagram that darkens the parts each topic touches.

**Architecture:** A static Reveal deck (no bundler) built from four small JS
modules: `deck.js` (Reveal init, timer), `arch.js` (diagram highlight),
`lab-bridge.js` (drives ported lab scenes from Reveal fragments), and `ours.js`
(interactives copied from the old deck). The diagram is a committed
`.excalidraw` file rendered to SVG by the Excalidraw CLI and post-processed into
`data-part` groups by a Node script. A Node content checker enforces the slide
contract (beats, text budget, speaker notes, valid parts and scenes).

**Tech Stack:** Reveal.js 5.1.0 (vendored), plain ES modules for Node
scripts/tests (`node --test`, Node ≥ 22 from Pixi), `@excalidraw/cli@1.2.0` via
`npm exec`, decktape 3.12.0 (existing `presentation-pdf`, plus `--screenshots`
for review), Codex CLI (`codex exec -i` for visual review; image generation),
MiniMax video API (optional).

**Design skills:** `uiux-design-team:visual-design` sets the deck's aesthetic
direction and hierarchy (Task 1A) and is re-read whenever a review finding is
about hierarchy or aesthetics. `graphic-design:graphic-design` (Dez's skill,
`dezzie20/graphic-design`) produces the deck's graphics — title, section art,
demo QR card — through its brief → build → revise-without-drift → verify flow
(Task 10). Its own scope note says it is for graphics, not slide decks, so it is
not used for slide layout.

**Spec:** `docs/superpowers/specs/2026-12-02-concept-map-deck-design.md` (read
it first). Content source: `lectures/okf-memory-rs-concept-map.md` in the
private course repo `cdcore09/tcss-558a` (local clone `~/Documents/tcss-558a`).
Lab source: `~/Documents/tcss-558a/lectures/_lab/` and
`~/Documents/tcss-558a/lectures/*/session-00N/visual/src.html`. Old deck:
`presentations/okf-memory-rs/` (do not modify).

## Global Constraints

- Repo `lsetiawan/tcss-558a-presentation`, branch `feat/concept-map-deck`. Never
  commit to `main`.
- Pixi only; no `pip`/`conda`/`venv`. Node and Python come from the
  `presentation` environment (`pixi run -e presentation …`).
- Deck folder: `presentations/okf-memory-rs-concepts/`; served by
  `pixi run presentation-serve okf-memory-rs-concepts`, printed by
  `pixi run presentation-pdf okf-memory-rs-concepts`.
- Reveal canvas 1280×720; `?export` in the URL means PDF mode (decktape).
- Runs offline except Google Fonts and the live demo.
- On-screen text per topic slide: eyebrow, title, three beat lines, each beat ≤
  12 words.
- Motion: 200–300 ms for highlights and step changes, ~800 ms for slide
  transitions; honor `prefers-reduced-motion`.
- Diagram lit parts at full opacity, unlit parts at 0.2 opacity, 300 ms
  transition.
- The presentation code is never committed: not in HTML, QR, notes, or PDF.
- `MINIMAX_API_KEY` is read from the environment or
  `~/Documents/tcss-558a/.env`; never printed, logged, or committed.
- Generated media: images ≤ 400 KB, video ≤ 3 MB, muted, looped, each video with
  a still fallback.
- `pixi run pre-commit-all` passes before every commit; vendor files stay
  excluded.
- **Codex visual review gate:** after Tasks 5, 6, 7, 8, 9, 10 and 11, run
  `pixi run -e presentation visual-review okf-memory-rs-concepts --slides <range>`,
  read the report, fix every **critical** and **major** finding, re-run until
  none remain, and list the remaining **minor** findings in the task's commit
  body. Never mark a slide task done with an open critical/major finding.
- Commits use conventional-commit messages via the `/commit` skill; the PR goes
  through `/create-pr` only after Cordero reviews the full diff.

## Review Focus

1. **A `data-lit` typo or a part missing from the SVG** — the slide silently
   shows a fully faded diagram. Expect the checker to fail the build (Task 3
   test `unknown lit part fails`).
2. **Going backwards through a lab slide, or jumping to it by slide
   number/hash** — the scene must land on the step matching the visible
   fragments, not replay from 0 or drift. Expect `labTarget` to be state-based
   (Task 4 test `jump lands on visible count`).
3. **PDF export** — decktape shows each slide with all fragments visible; scenes
   must show their last step and the diagram its lit state (Task 4 test
   `export shows final step`, Task 11 PDF check).
4. **Don edits the diagram on excalidraw.com and adds an ungrouped shape** — the
   build must fail with the element id, not ship an unhighlightable shape (Task
   2 test `untagged element fails`).
5. **The presentation code leaking** — opening the deck without `?code=` must
   show "code given in the room", and the checker must reject any committed
   `code=` value (Task 9 tests `no code without param`,
   `checker rejects committed code`).

---

## File structure

```
presentations/okf-memory-rs-concepts/
├── index.html                      # all slides
├── DESIGN.md                       # visual direction (Task 1A, visual-design skill)
├── README.md                       # how to present, slide map, regenerate media
├── assets/
│   ├── vendor/                     # copied verbatim from okf-memory-rs/assets/vendor
│   ├── css/
│   │   ├── ssec-tokens.css         # copied verbatim
│   │   ├── deck.css                # copied from old deck (timer, chrome, base type)
│   │   ├── topic.css               # NEW: topic-slide template + diagram dock
│   │   └── lab.css                 # ported lab styles, scoped to .lab-host
│   ├── js/
│   │   ├── deck.js                 # Reveal init, timer, boot order
│   │   ├── arch.js                 # diagram load + highlight
│   │   ├── lab.js                  # lab engine (copied, 2 small patches)
│   │   ├── lab-bridge.js           # Reveal fragments ↔ lab scene steps
│   │   ├── lab-scenes/s001.js … s006.js   # session scene scripts, copied
│   │   ├── ours.js                 # old-deck interactives reused for beat 3
│   │   └── demo.js                 # runtime presentation code on the demo slide
│   ├── diagram/
│   │   ├── architecture.excalidraw # source of truth
│   │   └── architecture.svg        # built, committed
│   └── img/, video/                # generated media
scripts/
├── diagram-build.mjs               # render + tag parts
├── visual-review.sh                # screenshots → codex exec review report
├── visual-review-prompt.md         # review rubric and output format
└── check-deck.mjs                  # slide-contract checker
tests/
├── diagram-build.test.mjs
├── arch.test.mjs
├── lab-bridge.test.mjs
├── demo.test.mjs
└── check-deck.test.mjs
```

Browser modules (`arch.js`, `lab-bridge.js`, `demo.js`) export their pure
functions on `window.Deck*` **and** via a trailing
`if (typeof module !== "undefined") module.exports = {…}` guard so `node --test`
can `require` them through `createRequire`. No bundler.

---

### Task 1: Scaffold the deck and the test harness

**Files:**

- Create: `presentations/okf-memory-rs-concepts/index.html`,
  `assets/js/deck.js`, `assets/css/topic.css`, copies of `assets/vendor/*`,
  `assets/css/ssec-tokens.css`, `assets/css/deck.css`
- Create: `scripts/check-deck.mjs`, `tests/check-deck.test.mjs`
- Modify: `pixi.toml` (presentation feature tasks)
- Add: `docs/superpowers/specs/2026-12-02-concept-map-deck-design.md`, this plan

**Interfaces:**

- Produces:
  `checkDeck(html: string, opts: {parts: Set<string>, scenes: Set<string>}) -> string[]`
  (list of error messages; empty = pass), exported from
  `scripts/check-deck.mjs`; CLI `node scripts/check-deck.mjs <deckDir>` exits 1
  and prints errors when non-empty. Pixi tasks `deck-test` =
  `node --test tests/` and `deck-check` =
  `node scripts/check-deck.mjs presentations/okf-memory-rs-concepts`, both in
  `[feature.presentation.tasks]`.
- Produces: slide markup contract used by every later task — a topic slide is
  `<section class="topic" data-lit="…" data-lab="sceneId" data-lab-from="0" data-lab-to="3">`
  containing `.eyebrow`, `h2`, `.beat.concept`, `.beat.options`, `.beat.ours`,
  and `<aside class="notes">` with lines starting `A ·`, `B ·`, `Q:`.

- [ ] **Step 1: Write failing tests** in `tests/check-deck.test.mjs`:
  - `passes a valid topic slide` — fixture with all parts above → `[]`.
  - `beat over 12 words fails` → error contains `beat` and `12`.
  - `missing A/B/Q notes fails` → one error per missing marker.
  - `topic without eyebrow fails`.
  - `non-topic slides are not checked` — a `<section>` without `.topic` and no
    beats → `[]`.
- [ ] **Step 2:** `pixi run -e presentation deck-test` → FAIL (`checkDeck` not
      defined).
- [ ] **Step 3:** Implement `checkDeck` with regex/string parsing of
      `<section class="topic"…>…</section>` blocks (no DOM dependency). Word
      count = whitespace-split of the beat's text with tags stripped. Leave
      `parts`/`scenes` validation as no-ops for now (Tasks 3–4 add them).
- [ ] **Step 4:** Scaffold the deck: copy vendor, tokens and `deck.css` from
      `presentations/okf-memory-rs/`; `deck.js` = the old deck's
      `Reveal.initialize` block, `initTimer` (WARN at 25 min, END at 30 — change
      `WARN_MIN`/end to fit the 30-minute slot) and `initInert`, with
      `transitionSpeed: "default"` (~800 ms). `index.html` has a title slide
      only. `topic.css` defines the template from the spec sketch: grid
      `2fr 1fr` (visual | diagram dock) over a beats row; three type sizes
      (title, beat, eyebrow); `.beat.ours` hidden until its fragment shows.
- [ ] **Step 5:** `pixi run -e presentation deck-test` → PASS;
      `pixi run presentation-serve okf-memory-rs-concepts` renders the title
      slide; `pixi run pre-commit-all` → passes.
- [ ] **Step 6: Commit**
      (`feat(presentations): scaffold the concept-map deck and slide checker`),
      including the spec and this plan.

### Task 1A: Visual direction and the Codex review loop

**Files:**

- Create: `presentations/okf-memory-rs-concepts/DESIGN.md` (visual direction),
  `scripts/visual-review.sh`, `scripts/visual-review-prompt.md`
- Modify: `pixi.toml` (task `visual-review` in the presentation feature),
  `scripts/check-deck.mjs` (manifest), `tests/check-deck.test.mjs`,
  `assets/css/topic.css`

**Interfaces:**

- Consumes: `checkDeck` (Task 1).
- Produces:
  `deckManifest(html: string) -> Array<{n: number, title: string, lit: string|null, lab: string|null, a: string|null, b: string|null}>`
  exported from `check-deck.mjs`, and CLI flag
  `node scripts/check-deck.mjs <deckDir> --manifest` printing it as JSON.
  `scripts/visual-review.sh <deck> [--slides=A-B]` serves the deck on a free
  port (same pattern as `presentation.sh pdf`), captures PNGs with
  `npm exec --yes --package=decktape@3.12.0 -- decktape reveal --screenshots --screenshots-directory .presentation-build/review/<deck>/<timestamp> --screenshots-size 1280x720 [--slides A-B] …/index.html?export <tmp.pdf>`,
  writes the manifest next to them, then runs
  `codex exec --skip-git-repo-check -s read-only -o <dir>/review.md -i <each png> "$(cat scripts/visual-review-prompt.md) <manifest JSON>"`
  and prints the report path. Output stays under gitignored
  `.presentation-build/`.
- `visual-review-prompt.md` asks Codex to review each screenshot against the
  manifest and the deck rules, and to answer only in this format, one block per
  finding, ranked by severity:

  ```
  ### Slide <n> · <critical|major|minor> · <category>
  Problem: <what is wrong, where on the slide>
  Fix: <a concrete change: selector/property/value, or content edit>
  ```

  Categories and what each checks: **legibility** (text clipped, overlapping,
  under 24 px at 1280×720, contrast below WCAG AA); **hierarchy** (squint test:
  visual first, lit diagram second on the ours beat, text last; ≤ 3 type sizes);
  **highlight** (diagram lit parts match the manifest's `lit`; unlit parts
  visibly faded); **text budget** (any beat over 12 words, paragraphs, lists
  over 3 items); **consistency** (same template, spacing, eyebrow style as other
  topic slides); **look** (generic AI-default styling, stock-looking imagery,
  clashes with the hand-drawn diagram/lab style); **story** (the slide's point
  can't be told from the visual alone). Severity: critical = unreadable or wrong
  content shown; major = breaks a deck rule or the squint test; minor = polish.

- [ ] **Step 1:** Invoke `uiux-design-team:visual-design`. With the spec's
      "Visual language" section, the SSEC tokens and the `tim-gabe-design`
      concepts it cites, write `DESIGN.md`: aesthetic direction in 3–4
      sentences; the three type sizes and weights; color roles (ink, faded, lit,
      accent, lab message/ok/bad) mapped to SSEC tokens and the lab palette;
      spacing unit; motion values; "the one decision only we'd make" (hand-drawn
      diagram + lab scenes). Apply it to `topic.css` variables.
- [ ] **Step 2: Write failing test** `manifest lists topic slides` — fixture
      with two topic slides and one non-topic → two entries with `n`, `title`,
      `lit`, `lab`, `a`, `b` (A/B parsed from the first word after `A ·` / `B ·`
      in notes).
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement `deckManifest` and
      `--manifest`. **Step 5:** Run → PASS.
- [ ] **Step 6:** Write `visual-review.sh` and the prompt; add the pixi task.
      Smoke-run it on the title slide: the report file exists and is in the
      block format (if Codex returns free text, tighten the prompt until it
      doesn't).
- [ ] **Step 7:** `pre-commit-all` → pass; commit
      (`feat(presentations): visual direction and the Codex screenshot review`).

### Task 2: Architecture diagram and build pipeline

**Files:**

- Create: `scripts/diagram-build.mjs`, `tests/diagram-build.test.mjs`,
  `presentations/okf-memory-rs-concepts/assets/diagram/architecture.excalidraw`,
  `…/architecture.svg`
- Modify: `pixi.toml` (task `diagram-build`)

**Interfaces:**

- Produces: `assignParts(elements: object[]) -> Map<elementId, part>` (throws
  `Error` naming every untagged element id);
  `tagSvg(svg: string, elements: object[], parts: Map) -> string` (wraps the
  i-th top-level `<g>` of the render in `<g data-part="…">` for the i-th
  non-deleted element, merging consecutive same-part groups; throws if the `<g>`
  count ≠ non-deleted element count). CLI:
  `node scripts/diagram-build.mjs <path-without-ext>` reads `<p>.excalidraw`,
  runs
  `npm exec --yes --package=@excalidraw/cli@1.2.0 -- excalidraw render <p>.excalidraw --out <tmp>.svg`,
  writes `<p>.svg`. Pixi task `diagram-build` runs it on the deck's
  `assets/diagram/architecture`.
- Produces: the part vocabulary, exactly:
  `agents mcp hub store replica cluster leader peer-net worker files client-net sync harness`.

- [ ] **Step 1: Write failing tests:**
  - `tags by customData.part` — two elements with `customData.part` hub/store
    and a 2-`<g>` SVG → output contains `data-part="hub"` then
    `data-part="store"`.
  - `inherits part through a shared group` — untagged text with `groupIds`
    shared with a tagged rect → same part.
  - `untagged element fails` — throws, message contains the element id.
  - `skips deleted elements` — `isDeleted: true` element not counted.
  - `count mismatch fails` — 3 elements, 2 `<g>` → throws with both counts.
- [ ] **Step 2:** `pixi run -e presentation deck-test` → the five fail.
- [ ] **Step 3:** Implement `assignParts`, `tagSvg`, and the CLI in
      `scripts/diagram-build.mjs`. The SVG emits one top-level `<g>` per element
      in file order (probed 2026-12-02 with CLI 1.2.0); keep the
      `<defs>`/`<style>` the CLI emits.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5: Draw the diagram.** Start from the concept map's Mermaid
      flowchart (`excalidraw mermaid` via the same `npm exec` package), then
      edit the JSON: one group per part, `customData.part` on one element of
      each group, the cluster labeled "5 members by default (f = 2); 3 in the
      live demo", `leader` as its own group inside the cluster, `harness` off to
      the right edge, `client-net`/`peer-net`/`sync` as the arrows. Colors from
      `ssec-tokens.css`; hand-drawn roughness 1. Keep it legible at 420 px wide
      (the dock).
- [ ] **Step 6:** `pixi run -e presentation diagram-build` → writes the SVG;
      `grep -o 'data-part="[^"]*"' …/architecture.svg | sort -u` lists all 13
      parts.
- [ ] **Step 7:** If the `excalidraw-app` MCP is loaded, call
      `export_to_excalidraw` with the file's elements and record the share URL
      in the deck README (Task 11); otherwise note "share link: TODO by hand"
      there.
- [ ] **Step 8: Commit**
      (`feat(presentations): add the architecture diagram and its build`).

### Task 3: Diagram highlight runtime

**Files:**

- Create: `presentations/okf-memory-rs-concepts/assets/js/arch.js`,
  `tests/arch.test.mjs`
- Modify: `assets/css/topic.css`, `index.html` (dock element + script tag),
  `assets/js/deck.js` (boot), `scripts/check-deck.mjs`

**Interfaces:**

- Consumes: `architecture.svg` with `data-part` groups (Task 2); slide
  `data-lit` (Task 1).
- Produces: `parseLit(attr: string|null) -> null | "all" | Set<string>`;
  `applyLit(svgRoot: Element, lit: null|"all"|Set) -> void` (sets `data-on` on
  each `[data-part]`; on the dock sets `hidden` when `lit` is null);
  `initArch(): Promise<void>` fetches the SVG once into `#arch-dock` and
  re-applies on Reveal `ready`, `slidechanged`, `fragmentshown`,
  `fragmenthidden`. On topic slides the lit state applies only once `.beat.ours`
  is visible; before that every part is faded (`lit = new Set()`). `checkDeck`
  gains: every `data-lit` token must be in `opts.parts` or be `all`.
- `deck-check` CLI reads parts from `architecture.svg` and passes them in.

- [ ] **Step 1: Write failing tests:** `parseLit(null)→null`,
      `parseLit("all")→"all"`, `parseLit(" hub  store ")→Set{hub,store}`; in
      `check-deck.test.mjs`, `unknown lit part fails` (`data-lit="hubb"` → error
      naming `hubb`).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. CSS: `[data-part]{transition:opacity .3s}`;
      `[data-part]:not([data-on])` at `opacity:.2`; reduced motion → no
      transition. The dock is one persistent `<div id="arch-dock">` outside
      `.slides`, positioned over the template's right column.
- [ ] **Step 4:** Tests → PASS. Add a temporary topic slide
      `data-lit="hub store"`; serve; press → until `.beat.ours` shows; hub and
      store go dark, the rest fade. Screenshot to confirm, then remove the temp
      slide.
- [ ] **Step 5: Commit**
      (`feat(presentations): highlight diagram parts per slide`).

### Task 4: Port the lab engine and drive it from Reveal

**Files:**

- Create: `assets/js/lab.js`, `assets/css/lab.css`,
  `assets/js/lab-scenes/s001.js`…`s006.js`, `assets/js/lab-bridge.js`,
  `tests/lab-bridge.test.mjs`
- Modify: `index.html`, `deck.js`, `scripts/check-deck.mjs`,
  `.pre-commit-config.yaml` (codespell skip for `lab-scenes/` and `lab.js`, as
  the course repo does)

**Interfaces:**

- Consumes: course repo `lectures/_lab/lab.js`, `lab.css`, and the single
  `<script>` of each `session-00N/visual/src.html` (an IIFE calling
  `scene(id, def)` for each scene; it shares session-local helpers, so copy the
  whole IIFE per session, not individual scenes). Scenes whose host is absent
  are skipped by the engine (`console.warn` only).
- Patches to the copied `lab.js` (the only edits; mark each `// deck patch`):
  (a) keep scenes in a `Map` by id and expose `Lab.get(id)` returning the `api`
  (`{next, back, reset, goto, idx}`); (b) `Lab.noAsk = true` makes `askOf`
  return `null` so predict prompts never block the talk.
- `lab.css`: scope to `.lab-host` — move `:root` variables onto `.lab-host`,
  delete the global `*`, `body`, `h1–h3` rules, hide `.bar` (transport) and
  `.ask` inside the deck.
- Produces: `labTarget(from: number, to: number, visible: number) -> number` (=
  `min(from + visible, to)`); `syncLab(slide: Element, animate: boolean)`: reads
  `data-lab*`, counts visible `.fragment.lab-step` on the slide, and calls
  `api.next()` when the target is exactly `api.idx + 1` and `animate`, else
  `api.goto(target)`. In `?export` mode it calls `goto(to)`. The host is
  `<div class="card lab-host" data-scene="…">` inside the slide's visual area;
  the slide carries `to − from` empty `<span class="fragment lab-step"></span>`,
  placed **before** the `.beat.ours` fragment. `checkDeck` gains: `data-lab`
  must be in `opts.scenes`; lab-step count must equal `to − from`.
- `deck-check` reads scene ids by grepping `scene\("([a-z0-9-]+)"` across
  `lab-scenes/*.js`.

- [ ] **Step 1: Write failing tests:** `labTarget(0,3,0)=0`,
      `labTarget(0,3,2)=2`, `labTarget(1,4,9)=4`; `jump lands on visible count`
      (fake api records calls: visible=2, idx=0 → `goto(2)`, not two `next()`s);
      `step forward animates` (idx=1, visible=2, animate → `next()`);
      `export shows final step` (`?export` → `goto(to)`); checker tests
      `unknown scene fails`, `lab-step count mismatch fails`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Copy and patch the engine and CSS; copy the six session
      scripts; implement `lab-bridge.js` and the checker rules; boot order in
      `deck.js`: `initArch` → session scripts already ran → `initLabBridge`
      (hooks `ready`, `slidechanged`, `fragmentshown`, `fragmenthidden`).
- [ ] **Step 4:** Tests → PASS. Temp slide with
      `data-lab="bully" data-lab-from="0" data-lab-to="3"`: → steps the scene 3
      times, ← steps back, `#/n` deep link lands on step 0, `?export` shows
      step 3. Remove the temp slide.
- [ ] **Step 5: Commit**
      (`feat(presentations): drive the lecture lab scenes from slide fragments`).

### Task 5: Topic template exemplar (slide 18, leader election)

**Files:** Modify `index.html`, `assets/css/topic.css`.

- [ ] **Step 1:** Build slide 18 from the slide table (below) to the spec's
      sketch: eyebrow `L4 §2.6 · Leader election`; visual = lab scenes `bully`
      (s004) then `raft` (s005) — use `bully` steps 0–3 and add the s005 `raft`
      scene as a second host revealed by a fragment; beats: concept, options
      (Bully · Ring · Raft), ours; diagram lit `cluster leader peer-net` on the
      ours beat; notes with `A ·` (Don), `B ·` (Cordero), `Q:` + answer.
- [ ] **Step 2:** `pixi run -e presentation deck-check` → no errors.
- [ ] **Step 3:** Serve and screenshot each fragment state. Run the squint test
      (blur the screenshot): the scene is seen first, the lit diagram second on
      the ours beat, text last. Adjust `topic.css` until true.
- [ ] **Step 4:** Run the Codex visual review on slide 18 and fix to zero
      critical/major (Global Constraints).
- [ ] **Step 5:** Show Cordero the screenshots and the final review report
      before Task 6 (the template is copied 20 times; a change later is
      expensive).
- [ ] **Step 6: Commit**
      (`feat(presentations): topic-slide template with the leader-election exemplar`).

### Tasks 6–8: Topic slides

Each task builds its slides with the Task 5 template, from the concept-map
section named in the table, following the spec's "Content rules" and "Instructor
question style": name the lecture category first, define every term the slide
names in ≤ 12 words, state what we don't guarantee, contrast with the reference
system (Dynamo / Raft paper / Chubby), reasons as _faster_, _simpler_ or
_correct_. Before writing a claim, check it against okf-memory-rs `main` when
the concept map's line numbers look stale; #210 (leader forwarding on cluster
`/mcp` for bearer calls) supersedes the map's "followers answer 421" row. Each
task ends: `deck-check` clean → Codex visual review on the task's slide range,
fixed to zero critical/major → `pre-commit-all` → commit with remaining minor
findings in the body.

| #   | Topic (concept-map section)                  | Lab scene(s), steps                               | Beat-3 visual                     | `data-lit`                 | A / B         |
| --- | -------------------------------------------- | ------------------------------------------------- | --------------------------------- | -------------------------- | ------------- |
| 5   | Architectural styles                         | s001 `coord`                                      | diagram                           | `mcp hub cluster worker`   | Don / Cordero |
| 6   | Distribution transparency                    | new small scene or none                           | diagram                           | `agents client-net hub`    | Don / Cordero |
| 7   | Five failure modes + 8 fallacies             | s001 `fallacies`, s002 `timeouts`                 | table of 5 modes → handling       | `store harness peer-net`   | Cordero / Don |
| 8   | Timeout failure detection                    | s001 `slowdead`                                   | diagram                           | `cluster peer-net`         | Don / Cordero |
| 9   | Scalability                                  | s001 `state`                                      | diagram                           | `hub worker`               | Don / Cordero |
| 10  | RPC; sync/async; transient/persistent        | s002 `rpc`, `sync`, `persist`                     | 2×2 grid placing our paths        | `client-net replica sync`  | Cordero / Don |
| 11  | Delivery semantics + idempotence             | s002 `semantics`                                  | old deck `initEO`                 | `client-net hub store`     | Don / Cordero |
| 12  | Tree / flooding / gossip                     | s002 `tree`                                       | diagram                           | `peer-net`                 | Don / Cordero |
| 13  | Physical clocks                              | s003 `skew`, `ntp`                                | diagram                           | `hub`                      | Don / Cordero |
| 14  | Order over time                              | s003 `make`                                       | old deck `initOrder`              | `hub store leader`         | Don / Cordero |
| 15  | Happens-before, Lamport, vector              | s003 `hb`, `lamport`, `vector`                    | diagram                           | `replica sync`             | Cordero / Don |
| 16  | Conflicts as records                         | s005 `concurrent`                                 | old deck `initMerge`              | `hub replica`              | Cordero / Don |
| 17  | Mutual exclusion                             | s004 `central`, `ricart`, `tokenring` → `compare` | diagram                           | `hub replica`              | Cordero / Don |
| 18  | Leader election                              | s004 `bully`, s005 `raft`                         | diagram                           | `cluster leader peer-net`  | Don / Cordero |
| 19  | Replication and its price                    | s005 `replication`                                | old deck `initRaft`               | `cluster replica`          | Cordero / Don |
| 20  | Consistency models; ReadIndex                | s005 `schedules`                                  | consistency ladder, "we sit here" | `leader cluster replica`   | Don / Cordero |
| 21  | Primary-based vs quorum                      | s006 `primary`, `quorum`, `quorum-fail`           | majority-of-5 overlap figure      | `leader cluster worker`    | Don / Cordero |
| 22  | Consensus; 2f+1 vs 3f+1                      | s006 `majority`, `howmany`                        | diagram                           | `cluster peer-net`         | Don / Cordero |
| 23  | Checkpointing and recovery                   | s006 `ckpt-cost`, `recovery-line`                 | diagram                           | `store cluster`            | Don / Cordero |
| 24  | Failure detection, partitions, fault testing | none (new scene optional)                         | old deck `initCap`                | `harness cluster peer-net` | Cordero / Don |

Steps per scene: use the scene's first 2–4 steps (`data-lab-to` ≤ 4); pick the
steps that end on the contrast the beat needs. Where a slide has two scenes, the
second host replaces the first on a fragment. "old deck `initX`" means: copy
that function, its markup and its CSS from `presentations/okf-memory-rs/` into
`ours.js` / `topic.css`, called from `deck.js` boot; mark slides 11, 16, 19
`data-skippable` with a one-line fallback in notes.

### Task 6: Opening + Part I (slides 1–12)

- [ ] Title (1); problem (2: reuse old deck's lost-write
      `initRace`/`drawWriters`); why rewrite + the one rule (3); whole system
      (4: `data-lit="all"`, states concretely: N members, processes vs pods vs
      VMs, one leader per group); Part I opener; slides 5–12 per table. Slide 7
      names all five failure modes (crash, omission, timing, response,
      Byzantine) with how each is handled or why not.
- [ ] Verify + commit (`feat(presentations): opening and Part I topic slides`).

### Task 7: Part II (slides 13–18)

- [ ] Part II opener; slides 13–17 per table (18 exists from Task 5).
- [ ] Verify + commit (`feat(presentations): Part II topic slides`).

### Task 8: Part III (slides 19–24)

- [ ] Part III opener; slides 19–24 per table. Slides 21–22 show the arithmetic
      on screen: majority of 5 is 3, any two majorities share a member, 2f+1 = 5
      tolerates f = 2, 3f+1 would need 7.
- [ ] Verify + commit (`feat(presentations): Part III topic slides`).

### Task 9: Demo, wrap-up, backups

**Files:** Create `assets/js/demo.js`, `tests/demo.test.mjs`,
`assets/img/codespace-qr.svg`; modify `index.html`, `scripts/check-deck.mjs`,
`pixi.toml` (add `qrcode` from conda-forge to the presentation feature only if
no QR generator is available).

**Interfaces:**

- Produces: `codeFromUrl(search: string) -> string|null` (value of `code`,
  trimmed, `null` if absent/empty);
  `renderCode(slide: Element, code: string|null)` fills `.demo-code` with the
  code or the text `code given in the room`. `checkDeck` gains: fail if the HTML
  contains `code=` followed by a non-placeholder value or any `OKF_HUB_TOKEN`
  value.

- [ ] **Step 1: Write failing tests:** `no code without param`
      (`codeFromUrl("")===null`, `codeFromUrl("?code=")===null`); `reads code`
      (`"?code=abc123"→"abc123"`); `checker rejects committed code` (HTML with
      `?code=abc123` → error).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Slides: 25 demo hand-off (QR of
      `https://codespaces.new/lsetiawan/tcss-558a-presentation`,
      `data-lit="agents client-net cluster"`, what the room does in three
      verbs); 26 results — E1/E2/E4 numbers from okf-memory-rs #92 as figures
      with axis-explaining notes, E5 failover and full E1/E2 "pending" (#95); 27
      drift (5 members, mTLS TCP, `okf_resolve` scope, #210 forwarding); 28
      design decisions (~6 rows of the concept map's table, as a visual not a
      table if it reads better); 29 every lecture in the design (`all`); 30
      conclusion + AI-use declaration (proposal
      `sections/08-ai-acknowledgment.tex`); 31 Questions (`all`). Backups after
      31 under a vertical stack reachable with ↓: distributed vs parallel;
      transient/persistent × sync/async with our examples; consistency ladder;
      five failure modes; CAP/PACELC; 2PC vs Raft; vector clocks (s003
      `vector`). Notes list the backup titles.
- [ ] **Step 6:** Verify (`deck-test`, `deck-check`, screenshots,
      `pre-commit-all`) + commit
      (`feat(presentations): demo, results, wrap-up and backup slides`).

### Task 10: Generated imagery and optional video

**Files:** `assets/img/*.jpg|webp`, `assets/video/*.mp4` + `*-still.jpg`,
`index.html`, README media section.

- [ ] **Step 1:** Invoke `graphic-design:graphic-design`. Establish its design
      brief from `DESIGN.md` (brand kit = SSEC tokens + lab palette, hand-drawn
      ink, no stock gloss, no text baked into images, 16:9 at 1280×720 plus a
      1:1 for the QR card). Record the brief and revision record in the README's
      media section; every image prompt starts from it.
- [ ] **Step 2:** Following that skill's build step, generate with Codex image
      generation (`codex exec` with the prompt, saving to the deck's
      `assets/img/`): title, problem (2), Part I/II/III openers, conclusion. Six
      images max. Compress to ≤ 400 KB (`sips`/`cwebp` if present, else
      re-request smaller). Look at every image before committing it.
- [ ] **Step 3 (optional, skip if short on time):** MiniMax video for the three
      Part openers: source `MINIMAX_API_KEY` without echoing it; create a
      video-generation task from the image (image-to-video), poll the task,
      download the file — confirm the current endpoint names in MiniMax's API
      docs first. Each ≤ 3 MB, muted, `loop playsinline`, with its still as
      `poster`; in `?export` mode the still is shown instead.
- [ ] **Step 3b:** Demo QR card (slide 25): the QR SVG from Task 9 composed on a
      card per the brief; revise without drift if it already exists.
- [ ] **Step 4:** Run the graphic-design skill's verify step, then the Codex
      visual review on slides 1–4, the Part openers, 25 and 30; fix to zero
      critical/major; `pre-commit-all` (check-added-large-files) passes; commit
      (`feat(presentations): generated section art`).

### Task 11: Final verification and hand-off

- [ ] `pixi run -e presentation deck-test` and `deck-check` → clean.
- [ ] Full-deck Codex visual review (`visual-review okf-memory-rs-concepts`, no
      range) → zero critical/major; save the final report's minor list to the PR
      description.
- [ ] `pixi run presentation-pdf okf-memory-rs-concepts` → open the PDF; every
      topic slide shows its last scene step, the `.beat.ours` line, and the lit
      diagram; no demo code appears.
- [ ] Click through the whole deck at talk speed with the timer: main deck ≤ 25
      minutes of material; record the time per Part in the README.
- [ ] Offline check: disable network, reload; everything but fonts and the demo
      works.
- [ ] Write `presentations/okf-memory-rs-concepts/README.md`: present/print
      commands, slide map (#, topic, A/B, lit, scene), skippable slides and drop
      order (12, 9, 6), backup list, diagram rebuild (`diagram-build`) and the
      excalidraw.com link, media prompts and regeneration.
- [ ] Update `knowledge/` via the `okf-memory` skill: one concept recording the
      new deck, its structure and the A/B rule; `pixi run memory-validate`.
- [ ] `pixi run pre-commit-all` → pass; commit
      (`docs(presentations): README and project memory for the concept-map deck`).
- [ ] Cordero reviews the complete diff; then `/create-pr`.
