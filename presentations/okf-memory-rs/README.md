# okf-memory-rs: TCSS 558 final presentation

A Reveal.js deck that uses the SSEC slide design system. The tokens in
`assets/css/ssec-tokens.css` are copied verbatim from uw-ssec/presentations
`.agents/uw-slides/design-systems/ssec-brand/`. It runs in about 20 minutes and
has 22 slides.

## Present

```sh
pixi run presentation-serve okf-memory-rs          # http://127.0.0.1:8558/ · S = speaker notes · F = fullscreen
pixi run presentation-serve okf-memory-rs --open   # same, and open the browser
pixi run presentation-pdf okf-memory-rs            # → .presentation-build/okf-memory-rs.pdf (decktape, 1280x720)
```

Reveal.js 5.1.0 and rough.js 4.6.6 are vendored in `assets/vendor/`, so the deck
runs without a network connection. Only the Google Fonts load from the web, and
without them the deck falls back to system fonts. In the PDF, every fragment is
shown and each interactive slide appears in its starting state.

## What's interactive

| Slide           | Interaction                                                            |
| --------------- | ---------------------------------------------------------------------- |
| 2 The problem   | Step through a lost write, upstream vs okf-memory-rs                   |
| 6 Architecture  | Click a component for its role                                         |
| 7 Ordering      | Wall clock vs Lamport vs vector clocks vs one Raft log                 |
| 8 Replication   | Crash servers, partition the leader, write                             |
| 10 Exactly-once | Lose the reply or kill the leader, with and without an idempotency key |
| 11 Merge        | Lines, tags, scalar field, and blind write scenarios                   |
| 12 Deletes      | Death certificates on/off, then sync a stale replica                   |
| 13 CAP          | Cut the network, keep writing, heal                                    |
| 16 Milestones   | Click M9–M13 for issues and PRs                                        |
| 18 Bugs         | Flip cards                                                             |
| 20 Hypotheses   | H1–H4: evidence, what's still to run, what would refute it             |
| 21 Course map   | Lecture → design decisions                                             |

The speaker notes (`<aside class="notes">`) explain why each design was chosen
over the alternatives.

## Sources

The deck was copied from
[`presentations/okf-memory-rs/`](https://github.com/cdcore09/tcss-558a/tree/main/presentations/okf-memory-rs)
in the private course repo
[cdcore09/tcss-558a](https://github.com/cdcore09/tcss-558a). The proposal and
lecture sources below are in that repo.

- Proposal:
  [`proposal/sections/`](https://github.com/cdcore09/tcss-558a/tree/main/proposal/sections)
  (§6.1, the division of work, is left out on purpose).
- Evidence: okf-memory-rs milestones M9–M13 and PRs #104–#147, as of Nov 21.
  Results packages #92 and #95 are still open, so the deck shows "evidence so
  far" and "still to run" for each hypothesis.
- Lectures:
  [`lectures/`](https://github.com/cdcore09/tcss-558a/tree/main/lectures)
  sessions 1–6.

Codex made the images in `assets/img/`. The diagrams are drawn live with
rough.js, the renderer behind Excalidraw's hand-drawn style.
