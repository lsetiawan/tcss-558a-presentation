# okf-memory-rs, lecture by lecture

The TCSS 558 final presentation (Saturday 2026-12-05, 30-minute slot with
questions). It walks the course's lectures in order and ties each concept to the
okf-memory-rs code that uses it. Every topic slide has three beats: the lecture
concept, the lecture's options, and what we use. One speaker sets up the concept
and the other gives what we use; the beat labels name the speaker. Design rules:
[`DESIGN.md`](DESIGN.md). Content source: the concept map
(`lectures/okf-memory-rs-concept-map.md` in `cdcore09/tcss-558a`).

## Present

```bash
pixi run presentation-serve okf-memory-rs-concepts   # then open the printed URL
```

- **→ / Space** steps through beats and lab-scene steps; **↓** from "Questions?"
  opens the backup slides; **S** opens speaker notes (one `A ·`, `B ·` and `Q:`
  line per topic slide).
- **The presentation code** for the live demo is never committed. Open the deck
  as `index.html?code=<the code>` and the demo slide shows it; without `?code=`
  the slide says "given in the room". PDF export never shows it. `deck-check`
  fails if a code or hub token is ever written into the HTML.

Print a PDF (every slide in its finished state):

```bash
pixi run presentation-pdf okf-memory-rs-concepts
```

## Slide map

| #     | Slide                                                                                                                                          | Speakers (A / B) | Lit parts                         |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------- |
| 1     | Title                                                                                                                                          | both             | —                                 |
| 2–4   | Motivation: a lost write, loss at scale, writers                                                                                               | Cordero, Don     | —                                 |
| 5     | Our proposal                                                                                                                                   | Cordero / Don    | agents hub cluster leader replica |
| 6     | Research question, the one rule, H1–H4                                                                                                         | Cordero / Don    | —                                 |
| 7     | What runs where                                                                                                                                | Cordero / Don    | all                               |
| 8     | Part I opener (L1–L2)                                                                                                                          | —                | —                                 |
| 9–16  | Styles, transparency, failures, timeouts, scale, communication, delivery, dissemination                                                        | alternating      | per slide                         |
| 17    | Part II opener (L3–L4)                                                                                                                         | —                | —                                 |
| 18–23 | Clocks, order, logical clocks, conflicts, mutual exclusion, leader election                                                                    | alternating      | per slide                         |
| 24    | Part III opener (L5–L6)                                                                                                                        | —                | —                                 |
| 25–30 | Replication, consistency, quorums, 2f+1, recovery, fault testing                                                                               | alternating      | per slide                         |
| 31    | Wrap-up opener                                                                                                                                 | —                | —                                 |
| 32–33 | What changed from the proposal; what we paid                                                                                                   | Cordero / Don    | —                                 |
| 34    | Every lecture                                                                                                                                  | both             | all                               |
| 35    | Live demo: Codespace + code                                                                                                                    | Don / Cordero    | agents client-net cluster         |
| 36    | What we learned, AI use and questions (↓ for backups)                                                                                          | both             | —                                 |
| 37–38 | Backups: results measured; hypotheses shown vs pending                                                                                         | Don              | —                                 |
| 39–45 | Backups: distributed vs parallel, sync/async × transient/persistent, consistency ladder, five failures, CAP/PACELC, 2PC vs Raft, vector clocks | —                | —                                 |

## If time runs short

Drop in this order, saying the one line in the notes instead: 16 (no gossip), 13
(scalability), 10 (transparency). The demo falls back to slide 37 (results) if
the network fails.

## Diagram

`assets/diagram/architecture.excalidraw` is the editable source (open it on
excalidraw.com). Every element carries a `customData.part` (or shares a group
with one); rebuild the SVG after an edit:

```bash
pixi run -e presentation diagram-build
```

The build fails on an untagged element, so a new shape can't ship without a part
to highlight.

## Checks

```bash
pixi run -e presentation deck-test      # unit tests
pixi run -e presentation deck-check     # slide contract, lit parts, lab scenes, no code
pixi run -e presentation visual-review okf-memory-rs-concepts --slides=1-45
```
