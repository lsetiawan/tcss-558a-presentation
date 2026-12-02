# Concept-map deck: TCSS 558 final presentation (design)

Status: approved · 2026-12-02 · talk on Saturday 2026-12-05

## Intent and why

A new final-presentation deck for okf-memory-rs that walks the course the way
the concept map does: lecture by lecture, each concept tied to the code that
embodies it. The source is `lectures/okf-memory-rs-concept-map.md` in
`cdcore09/tcss-558a` (PR #115, dated 2026-12-01).

Why this shape (Cordero and Don, meetings of 2026-11-21 and 2026-11-29):

- Dr. Zhao asks fewer questions when lecture concepts are covered clearly and
  one by one. A past presenter did badly by going deep on ML and skipping the
  distributed-systems material.
- The oral questions cover the project and 2–3 random lecture concepts. Walking
  the lectures in order is the study guide for those questions.
- "We didn't use X, and here's why" counts as strong engineering reasoning.

The existing 22-slide deck (`presentations/okf-memory-rs/`) tells the project's
story. This deck tells the course's story through the project. It does not
replace the old deck in the repo; the old deck stays as a source of reusable
slides.

## Goals

1. Follow the concept map's order: Part I (L1–L2), Part II (L3–L4), Part III
   (L5–L6), then proposal drift, design decisions, results.
2. One Excalidraw architecture diagram, drawn with the Excalidraw MCP, that
   starts faded. On each concept slide, the parts that concept touches are drawn
   dark and the rest fade.
3. Cover all five failure modes from lecture (crash, omission, timing, response,
   Byzantine) and say how each is handled or why it isn't.
4. Use the lecture vocabulary: architectural/coordination style, replication,
   partitioning, transient vs persistent, synchronous vs asynchronous.
5. Every concept slide names the code location (file and line from the concept
   map) and, where one exists, the decision record.
6. Fits a 30-minute slot in which Dr. Zhao interrupts with questions: about 22
   minutes of planned material (including a ~3-minute demo), leaving ~8 minutes
   for interruptions.
7. Prepared for his question style (below): every concept slide has a likely
   question and a short answer in its notes, and backup slides cover the
   definitions he asks for.

## Non-goals

- Rewriting the concept map. The deck presents it; it does not re-derive it.
- New experiments or results. The deck reports what exists.
- Changing the Codespace demo or the AKS hub (Don owns those).
- Deleting or editing the old deck.

## Anti-goals (failure even if it "works")

- Too much ML or agent framing. Agents are the motivation, not the topic.
- Code-dump slides. One code location and one sentence of "why" per concept, not
  file listings.
- A diagram that highlights the wrong component, or claims that contradict the
  code (see "Known drift" below).
- A deck that only works online. Everything but Google Fonts and the live demo
  must run offline, as the current deck does.

## Constraints

- Repo: `lsetiawan/tcss-558a-presentation`. New deck at
  `presentations/okf-memory-rs-concepts/`, served with the existing tasks:
  `pixi run presentation-serve okf-memory-rs-concepts` and
  `pixi run presentation-pdf okf-memory-rs-concepts`.
- Reuse the current deck's stack: Reveal.js 5.1.0 (vendored), SSEC tokens
  (`assets/css/ssec-tokens.css`), the talk timer, slide-number layout, and
  speaker notes in `<aside class="notes">`.
- `pixi run pre-commit-all` must pass. Vendor files stay excluded.
- PDF export must show every slide in a readable state, with the diagram in that
  slide's highlight state.
- Deadline: rehearsable by Thursday 2026-12-03 evening, so Friday is for
  practice.

## Approaches considered

| Approach                                                                                                                                                                                           | Trade-off                                                                                  | Outcome                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| **A. One Excalidraw diagram, highlight in the browser.** Draw once with the MCP, keep the `.excalidraw` source, export one SVG with named groups, and let deck JS dim and darken groups per slide. | One editable source; smooth transitions; needs a small script and named groups in the SVG. | **Chosen** (Cordero, 2026-12-02)                   |
| B. One PNG per concept from Excalidraw.                                                                                                                                                            | Simplest and most robust; ~20 re-exports per diagram change; no transitions.               | Rejected: hard to maintain under a 3-day deadline. |
| C. Draw live with rough.js like the old deck.                                                                                                                                                      | Easy highlights; skips the Excalidraw MCP and Don can't edit it in Excalidraw.             | Rejected: not what was asked.                      |

## The architecture diagram

### Source and export

- Source of truth: `assets/diagram/architecture.excalidraw`, committed. A first
  layout can come from the concept map's Mermaid flowchart via
  `excalidraw mermaid`, then be refined by hand or in excalidraw.com.
- Build: the official Excalidraw CLI (`@excalidraw/cli`, pinned to 1.2.0)
  renders it locally to SVG with no account and no upload. It runs as
  `pixi run diagram-build`, with Node.js from Pixi (CLI needs Node 22+ and a
  local Chromium-family browser). The built `assets/diagram/architecture.svg` is
  committed, so serving the deck never needs the CLI.
- The Excalidraw MCP App (`excalidraw-app`) is optional, for sketching and for a
  shareable excalidraw.com link for Don.
- Part mapping (probed 2026-12-02): the CLI's SVG emits one `<g>` per
  non-deleted element, in file order, with no ids or group names. The build
  script reads the `.excalidraw` file alongside, takes each element's part from
  `customData.part`, else from any group it shares with a tagged element, and
  wraps the matching `<g>` in `<g data-part="…">`. Don can edit anywhere; a new
  shape only needs to be grouped with an existing part. The build fails if any
  element ends up with no part or if the `<g>` count doesn't match the element
  count.

### Parts (the `data-part` vocabulary)

Taken from the concept map's five deployable pieces plus what links them:

| `data-part`  | What it is                                                                     |
| ------------ | ------------------------------------------------------------------------------ |
| `agents`     | AI agents as MCP clients                                                       |
| `mcp`        | `okf-mcp`, single-process stdio baseline                                       |
| `hub`        | `okf-hub`, per-bundle sequencer                                                |
| `store`      | SQLite / Postgres store (CAS append, group commit)                             |
| `replica`    | `okf-replica`, encrypted offline copy with a write queue                       |
| `cluster`    | `okf-hub-cluster` Raft group (leader + followers)                              |
| `leader`     | the Raft leader inside `cluster`, separately highlightable                     |
| `peer-net`   | mTLS TCP peer links between Raft members                                       |
| `worker`     | Cloudflare Worker + one Durable Object per bundle                              |
| `files`      | the Markdown bundle on disk                                                    |
| `client-net` | the MCP/HTTP links from agents to servers                                      |
| `sync`       | replica push/pull and the 421/forwarding path to the cluster                   |
| `harness`    | fault proxy, Docker faults, history checker (test side, drawn off to one edge) |

The cluster is labeled "5 members by default (f = 2); 3 in the live demo", since
the chart defaults to 5 and the AKS demo runs 3.

### Highlight behavior

- Each concept slide carries `data-lit="hub store"` (space-separated parts).
- Lit parts: full stroke and fill. Others: about 20% opacity. A 300 ms
  transition between slides.
- The diagram is one persistent element shown on concept slides (it does not
  re-render per slide), placed beside the slide text. Slides without `data-lit`
  hide it.
- `data-lit="all"` shows everything dark (the overview slide).
- Works in the PDF export: the state is set on `slidechanged` and on `ready`,
  and decktape's per-slide capture picks it up.

## Slide plan

About 31 slides in the main deck, plus backup slides. Section headings and
lecture refs follow the concept map. The `lit` column is the starting proposal
for `data-lit`; the builder checks each against the code reference in the
concept map.

| #                                                               | Slide                                                                                                                 | Lit parts                 | Speaker |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------- |
| 1                                                               | Title                                                                                                                 | —                         | both    |
| 2                                                               | The problem: agents losing acknowledged writes (reuse old slide 1's lost-write demo)                                  | —                         | both    |
| 3                                                               | Why rewrite: Go agent memory's limits, the one rule ("an ack'd write is never lost; say _unknown_ rather than guess") | —                         | both    |
| 4                                                               | The whole system                                                                                                      | all                       | Cordero |
| **Part I · L1–L2: Foundations and communication**               |                                                                                                                       |                           |         |
| 5                                                               | Architectural styles (L1 §2.6): one diagram, four deployments                                                         | mcp hub cluster worker    | Cordero |
| 6                                                               | Distribution transparency (L1 §2.7)                                                                                   | agents client-net hub     | Cordero |
| 7                                                               | Five failure modes (crash, omission, timing, response, Byzantine) and the 8 fallacies                                 | store harness peer-net    | both    |
| 8                                                               | Timeout-based failure detection (L1 proc. B)                                                                          | cluster peer-net          | Cordero |
| 9                                                               | Scalability (L1 §2.10): one sequencer per bundle, ~140 writes/s cap                                                   | hub worker                | Cordero |
| 10                                                              | RPC and message passing; sync vs async, transient vs persistent (L2 §2.1–2.4)                                         | client-net replica sync   | Don     |
| 11                                                              | Delivery semantics and idempotence (L2 §2.6–2.7) — reuse old exactly-once interactive                                 | client-net hub store      | Cordero |
| 12                                                              | Tree, flooding, gossip (L2 §2.8) — and why we don't gossip                                                            | peer-net                  | Cordero |
| **Part II · L3–L4: Time, clocks, coordination**                 |                                                                                                                       |                           |         |
| 13                                                              | Physical clocks and their limits (L3 §2.1)                                                                            | hub                       | Cordero |
| 14                                                              | Order beats absolute time: sequence numbers + `base_version` (L3 §2.2) — reuse old ordering interactive               | hub store leader          | Cordero |
| 15                                                              | Happens-before, Lamport, vector clocks — why none (L3 §2.3–2.5)                                                       | replica sync              | Don     |
| 16                                                              | Conflicts kept as records, `okf_resolve` (L3 §2.6) — reuse old merge interactive                                      | hub replica               | Don     |
| 17                                                              | Mutual exclusion: centralized, and why offline agents can't hold locks (L4 §2.1–2.5)                                  | hub replica               | Don     |
| 18                                                              | Leader election: Raft vs Bully vs Ring (L4 §2.6, L5 §2.1)                                                             | cluster leader peer-net   | Cordero |
| **Part III · L5–L6: Replication, consistency, fault tolerance** |                                                                                                                       |                           |         |
| 19                                                              | Replication and its price (L5 §2.2) — reuse old replication interactive                                               | cluster replica           | Don     |
| 20                                                              | Consistency models; ReadIndex not leases (L5 §2.3–2.7)                                                                | leader cluster replica    | Cordero |
| 21                                                              | Primary-based vs quorum protocols (L6 G1)                                                                             | leader cluster worker     | Cordero |
| 22                                                              | Consensus and fault masking: 2f+1 vs 3f+1 (L6 G2)                                                                     | cluster peer-net          | Cordero |
| 23                                                              | Recovery via checkpointing (L6 G2)                                                                                    | store cluster             | Cordero |
| 24                                                              | Failure detection, partitions, fault testing (L6, L1 §2.5) — reuse old CAP interactive                                | harness cluster peer-net  | Don     |
| **Wrap-up**                                                     |                                                                                                                       |                           |         |
| 25                                                              | Live demo hand-off: QR code + presentation code for the Codespace on the AKS hub                                      | agents client-net cluster | Don     |
| 26                                                              | Results: E1/E2/E4 measured (#92); E5 failover and full E1/E2 pending (#95)                                            | harness                   | Don     |
| 27                                                              | Where the code moved on from the proposal (5 members, mTLS TCP, `okf_resolve` scope, cluster forwarding)              | cluster peer-net          | both    |
| 28                                                              | Design decisions and trade-offs (the table, trimmed to ~6 rows)                                                       | —                         | both    |
| 29                                                              | Every lecture shows up in the design (course map, reuse old slide 21 idea)                                            | all                       | both    |
| 30                                                              | Conclusion + AI-use declaration (how Claude/Codex were used, as in proposal §8)                                       | —                         | both    |
| 31                                                              | Questions                                                                                                             | all                       | both    |

Timing budget (main deck, before interruptions): opening 3 min, Part I 5 min,
Part II 4 min, Part III 5 min, demo 3 min, wrap-up 2 min. Interactive slides run
in their quickest path; slides 11, 16 and 19 are marked **skippable** in notes
(static first frame says the point on its own). If time runs short, the order to
drop is 12, 9, 6 (one line each in notes for what to say instead).

Speaker split follows the 2026-11-21 meeting: Cordero presents the core, the
store, the hub, Raft, and the Durable Object; Don presents the offline replica,
the harness and history checker, and E1 with the demo. The speaker column is a
starting proposal, not a script; each slide's speaker notes name the speaker.

## The demo slide and the presentation code

The repo is public, and the presentation code guards Don's AKS hub. The code is
never committed: not in HTML, not in the QR, not in the PDF. (Builder-check
call, 2026-12-02.)

- The QR encodes the plain Codespace URL
  (`https://codespaces.new/lsetiawan/tcss-558a-presentation`).
- The code is shown at runtime only: the slide reads `?code=` from the deck's
  own URL when the presenter opens it with one. Without it, the slide says "code
  given in the room". The PDF never has it.

## Instructor question style (from the 2026-11-21 class)

Source: Cordero's Granola notes and transcript of the 2026-11-21 session, where
five students presented. What Dr. Zhao asked:

- **Lecture definitions, off-topic from the talk:** the difference between a
  distributed system and a parallel computing system; persistent vs transient
  communication; sequential vs causal consistency. He asks these at the end
  ("one more question about lectures") and mid-talk when a term appears.
- **Failure types beyond "node is down":** "Do you know any other types of
  failures other than unavailability?" — he was looking for Byzantine.
- **"Why X for this and Y for that?"** and then **"when you say better, do you
  mean faster or simpler?"** He pushes until the reason is specific.
- **Concrete setup:** "What are those 4 nodes — processes?", "How many
  coordinators do you have?"
- **Quorum math:** he caught N=4, W=R=2 having no read/write overlap.
- **AI use:** "Did you use AI to generate the figure?" AI help is fine, but "you
  want to be able to explain what's happening on the figure."
- He interrupts with "can you go back to the list?"

**The counter-example: Tim Fu's P2Play talk (~19 min, few questions).** He got
no end-of-talk "one more question about lectures" at all; Dr. Zhao closed with
"I have no more questions." What Tim did:

1. Walked the lecture categories in order, each opened by its name: placement
   and partitioning, logical clocks and conflict policy, coordination and leader
   election, communication ("transient TCP … asynchronous, non-blocking"),
   dissemination (gossip vs flooding), consistency model, fault tolerance
   (detection, then recovery), replication strategy, demo, experiments.
2. Said what the system does **not** guarantee: "does not guarantee sequential
   or causal consistency … intended behavior is eventual consistency."
3. Contrasted each choice with the reference system: "Dynamo uses virtual nodes
   and consistent hashing; I use something simpler."
4. Owned simplifications when caught: N=4, W=R=2 had no overlap, and he said it
   was a deliberate simplification.
5. Ended with a balanced conclusion ("no single strategy is universally better")
   and an **AI-use declaration** slide.

The questions he did get landed exactly where he was vague: "works better" (→
"faster or simpler?"), "4 nodes" (→ "processes?"), and naming sequential/causal
without defining them (→ "what's the difference?").

What the deck does about it:

- **Every concept slide follows Tim's pattern:** the spoken first line names the
  lecture category ("Communication: transient or persistent, sync or async");
  then our choice; then what we do **not** guarantee or do; then the alternative
  not taken, with the reason stated as _faster_, _simpler_, or _correct_ — never
  "better".
- **Any lecture term a slide names gets a one-line definition on the slide**
  (e.g. "sequential: every node sees one same order of all writes"). Naming a
  term without defining it is what draws the definition question.
- **Every choice is contrasted with its reference system** where one exists:
  Dynamo (the proposal's base), Raft paper, Chubby-style locks.
- **Simplifications are stated before he finds them:** one sequencer per bundle
  caps a hot bundle near 140 writes/s; crash faults only, not Byzantine; the
  demo runs 3 members, not 5.

- Every concept slide's notes carry one likely question and a two-line answer,
  phrased the way he asks ("why X, not Y", "faster or simpler?").
- Slide 4 and the demo slide state concretely what runs where: how many members,
  processes vs pods vs VMs, one leader per group.
- Slides 21–22 show the quorum arithmetic explicitly (majority of 5 is 3, any
  two majorities overlap; 2f+1 vs 3f+1).
- Every results figure has notes explaining each axis and what a point means, so
  either speaker can explain it unprompted.
- **Backup slides** after "Questions" (not in the timing budget), reachable by a
  keyboard shortcut and listed in the notes: distributed vs parallel; persistent
  vs transient and sync vs async (2×2 with examples from our system); the
  consistency ladder (strict → linearizable → sequential → causal → eventual)
  with where we sit; the five failure modes table; CAP and PACELC; 2PC vs Raft;
  vector clocks worked example.
- The talk opens Part I by naming the five failure modes, so Byzantine is
  answered before he asks.

## Topic slide anatomy: three beats, two speakers

Cordero and Don each speak on every topic (decided 2026-12-02). Every topic
slide has the same three beats:

```
┌──────────────────────────────────────────────────────────────────┐
│ L4 §2.6 · Leader election                         (eyebrow)      │
├──────────────────────────────────────┬───────────────────────────┤
│                                      │                           │
│   [BEAT 1–2 VISUAL]                  │  [ARCHITECTURE DIAGRAM]   │
│   lab scene: Bully → Ring → Raft,    │  faded until beat 3,      │
│   stepped with →                     │  then cluster + leader +  │
│                                      │  peer-net go dark         │
│                                      │                           │
├──────────────────────────────────────┴───────────────────────────┤
│ 1 Concept: one-line definition   2 Options: Bully · Ring · Raft  │
│ 3 We use Raft: majority commit, no ID ordering needed (≤ 12 words)│
└──────────────────────────────────────────────────────────────────┘
```

1. **The concept** (Speaker A): the lecture idea, defined in one line.
2. **The options** (Speaker A): the alternatives the lecture gave, shown
   animated (see Visual language).
3. **What we use and why** (Speaker B): our choice, the reason (faster, simpler,
   or correct), what it does not guarantee, and the code location in the notes.
   The diagram highlight fires on this beat, which is also the visible cue for
   the hand-off.

**Who is A and who is B (approved by Cordero 2026-12-02):** B is the owner of
the code that topic lands in (2026-11-21 split); A is the other person. So it
alternates: on Raft, store and hub topics Don sets up the concept and Cordero
gives our choice; on replica, harness and checker topics the reverse. The slide
plan's speaker column becomes `A / B`. Speaker notes are split under **A ·** and
**B ·** headings; the likely question and answer sit under B.

## Visual language: show, don't tell

Text is complementary. The visual carries the point; the words label it.

- **On-screen text budget per topic slide:** eyebrow, title, and the three beat
  lines, each ≤ 12 words. No paragraphs, no bullet lists longer than three.
  Everything else goes in the notes.
- **Beats 1–2 use Don's visual labs** (`cdcore09/tcss-558a` #112,
  `lectures/_lab/lab.js` + `lectures/*/session-00N/visual/src.html`). They are
  step-through animated SVG scenes for nearly every lecture topic. Port the
  shared engine once into the deck and copy in the scene definitions each topic
  uses, driven by Reveal's arrow keys (each scene step = one fragment) so the
  PDF shows the final step. Scene-to-topic map (builder confirms):

  | Topic                                     | Lab scene(s)                                   |
  | ----------------------------------------- | ---------------------------------------------- |
  | Architectural styles                      | s1 `coherent`, `coord`                         |
  | Failure modes / fallacies                 | s1 `fallacies`, `slowdead`; s2 `timeouts`      |
  | Timeout failure detection                 | s1 `slowdead`; s2 `timeouts`                   |
  | Replication vs partitioning (scalability) | s1 `state`                                     |
  | RPC, sync/async, transient/persistent     | s2 `rpc`, `sync`, `persist`                    |
  | Delivery semantics                        | s2 `semantics`                                 |
  | Tree / flooding / gossip                  | s2 `tree`                                      |
  | Physical clocks                           | s3 `skew`, `ntp`                               |
  | Order over time                           | s3 `make`                                      |
  | Happens-before, Lamport, vector           | s3 `hb`, `lamport`, `vector`                   |
  | Conflicts                                 | s5 `concurrent`                                |
  | Mutual exclusion                          | s4 `central`, `ricart`, `tokenring`, `compare` |
  | Leader election                           | s5 `bully`, `ring`, `raft`                     |
  | Replication and its price                 | s5 `replication`                               |
  | Consistency models                        | s5 `schedules`                                 |
  | Primary-based vs quorum                   | s6 `primary`, `quorum`, `quorum-fail`          |
  | Consensus, 2f+1 vs 3f+1                   | s6 `majority`, `howmany`                       |
  | Checkpointing                             | s6 `ckpt-cost`, `recovery-line`                |

  Topics with no scene (distribution transparency, fault testing) get a small
  new scene in the same engine, or the diagram alone. Scenes run their shortest
  path in the talk (2–4 steps); they are not re-explained from scratch.

- **Beat 3 uses the architecture diagram,** plus, where a picture of _our_
  behavior helps (sequence numbers, 421 → forward, idempotent retry), a short
  scene in the same lab style or a reused interactive from the old deck.
- **Generated imagery** for the title, the problem slide, section openers (Part
  I/II/III) and the conclusion: Codex image generation (`image_generation`,
  stable in codex-cli 0.172), in one consistent art direction matched to the old
  deck's `assets/img/` set. Short looping video for section openers is optional,
  generated with MiniMax (Cordero's plan; `MINIMAX_API_KEY`, read from the
  gitignored `.env` in `cdcore09/tcss-558a` or the environment, never committed
  or printed); every video has a still fallback and the PDF uses the still.
  Generated media is committed, compressed (images ≤ 400 KB, video ≤ 3 MB,
  muted, looped).
- **Design rules,** from Cordero's `tim-gabe-design` OKF bundle:
  - Story first, slides second (the-futur `story-first-presentations`): the
    concept-map order _is_ the story; no slide exists without a beat in it.
  - Clean master layouts, not one-off slides (the-futur
    `storyboard-a-deck-on-cards`): build the topic-slide layout above as a
    single reusable template.
  - Hierarchy by scale, contrast and weight; three sizes per slide; run the
    squint test on every slide (nngroup
    `build-hierarchy-with-scale-contrast-and-weight`). The lit diagram parts are
    the highest-contrast thing on beat 3.
  - Motion: 200–300 ms for highlights and step changes, ~800 ms for slide and
    section transitions; springs where motion is physical (tim-gabe
    `fine-tune-animation-timing`). Honor `prefers-reduced-motion`.
  - Escape the AI default look (tim-gabe `escaping-the-ai-default-look`): the
    hand-drawn Excalidraw diagram plus the lab scenes' style is the one decision
    only we'd make; generated images follow it, not stock gloss.

## Content rules per concept slide

- Follow the three-beat anatomy and the text budget above.
- Title in plain words with the lecture reference in the eyebrow
  (`L3 §2.2 · Order beats absolute time`).
- One line on the lecture idea, one line on how okf-memory-rs applies it, one
  code location in monospace, and, where relevant, the "alternative not taken".
- Speaker notes: the longer explanation from the concept map, the decision
  record ID, and one likely oral question with a short answer.

## Known drift to handle

The concept map is dated 2026-12-01. Since then, okf-memory-rs #210 (merged
2026-12-02) added bearer codes and **follower-to-leader forwarding** on the
cluster's `/mcp`. The concept map's row "Followers answer 421, no forwarding" is
now only true for the cluster API and non-bearer calls. Slides 10, 21 and 27
must describe the current behavior. The builder checks any other claim used on a
slide against okf-memory-rs `main` when the concept map's line numbers look
stale.

## Interactive slides reused from the old deck

Old slides with matching concepts: lost-write demo (2), ordering (14),
exactly-once (11), merge (16), replication (19), CAP (24). Reuse their markup
and `deck.js` handlers by copying them into the new deck. Do not link to the old
deck's files. Interactive slides keep the diagram hidden if it would crowd them;
the builder decides per slide.

## Left to the builder

- Exact Excalidraw layout, colors from the SSEC tokens, and the
  element-to-`data-part` mapping method.
- Wording on each slide, within the content rules above.
- The answer for each slide's likely question, checked against the concept map
  and the code.
- Which old `deck.js` code to copy vs rewrite.
- Whether a slide needs splitting to stay readable.

## Done means

- `pixi run presentation-serve okf-memory-rs-concepts` shows all slides with
  correct highlights; spot-checked by screenshot on every concept slide.
- `pixi run presentation-pdf okf-memory-rs-concepts` produces a PDF where each
  concept slide shows its highlight state.
- `pixi run pre-commit-all` passes.
- The `.excalidraw` source and a shareable excalidraw.com link exist for Don.
- A PR opened through `/create-pr` after Cordero reviews the full diff.
