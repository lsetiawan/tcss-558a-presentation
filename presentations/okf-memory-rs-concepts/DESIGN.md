# Visual direction: the engineer's field notebook

Set with the `uiux-design-team:visual-design` skill on 2026-12-02. The deck
explains a working system one lecture idea at a time, to an instructor who
probes understanding. It should look like the notebook of the people who built
it: warm paper, hand-drawn diagrams that move, precise labels, and dark,
cinematic pages between the parts. Restraint everywhere else.

Inspiration: Desiree's "You Are the Brand!" deck
(`desiree-danielle/apps/presentations/public/you-are-the-brand/`, 2026-11-29)
for its big condensed title on the left, the visual owning the right side, one
interaction per slide with a small caps hint, and CSS-driven builds that print
in their finished state. Rules from Cordero's `tim-gabe-design` bundle: story
first, three sizes, squint test, tuned motion, no AI default look.

## The one decision only we'd make

The hand-drawn architecture diagram and Don's lab scenes are the deck's
signature. Everything else stays quiet so they read first. No stock photos on
topic slides, no gradients behind text, no glassmorphism or glow.

## Surfaces

| Surface | Used for                                      | Background                                                                                | Text                                        |
| ------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------- |
| Paper   | every topic slide                             | `--color-gold-50` #f9f7f2 with a 24 px notebook grid in `--color-gold-100` at 60%         | `--color-neutral-900`                       |
| Night   | title, Part I/II/III openers, demo, questions | `--color-purple-950` #1a0038, generated art on the right half behind a left-to-right veil | `--color-white`, eyebrow `--color-teal-500` |

## Type: three sizes on a topic slide

| Role  | Font                                         | Size / weight                                    | Notes                                   |
| ----- | -------------------------------------------- | ------------------------------------------------ | --------------------------------------- |
| Title | Encode Sans Compressed (`--font-compressed`) | 52 px / 700, tight leading 1.0, tracking -0.01em | 2–4 words, one line, sentence case      |
| Beat  | Open Sans (`--font-body`)                    | 24 px / 400, leading 1.3                         | the one key term per beat in 600 weight |
| Label | Encode Sans Compressed                       | 17 px / 700, caps, tracking 0.1em                | eyebrow, beat labels, hint, footer      |

Code paths appear only in speaker notes. Hero titles on Night slides use 88 px /
800 compressed (they are not topic slides).

## Color roles

| Role                          | Token                            | Hex                                   | Where                                                                            |
| ----------------------------- | -------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------- |
| Ink                           | `--color-neutral-900`            | #1a1d1f                               | text, lit diagram strokes                                                        |
| Faded                         | Ink at 0.2 opacity               | —                                     | unlit diagram parts                                                              |
| Brand                         | `--color-purple-700`             | #4b2e83                               | beat labels, eyebrow on paper, lit-part fill tint (12%)                          |
| Signature                     | `--color-teal-500`               | #2ad2c9                               | hand-drawn underline under titles, the "what we use" marker; never text on paper |
| Gold rule                     | `--color-gold-500`               | #b7a57a                               | hairlines, the footer pill border                                                |
| Lab message / ok / bad / role | lab palette                      | #9c5a00 / #0b7560 / #c43530 / #7a4cc4 | only inside lab scenes (already AA on light)                                     |
| Lab accent                    | remapped to `--color-purple-700` | #4b2e83                               | so scenes match the deck                                                         |

Contrast: every text pairing on paper is ≥ 4.5:1 (ink on paper 15.9:1, purple on
paper 10.3:1). Teal is decoration only.

## Topic-slide layout (1280×720, 8 px unit)

```
 48 ┌────────────────────────────┬────────────────────────────────────────────┐
    │ L4 §2.6 · LEADER ELECTION  │                                            │
    │ Who's in charge?           │   STAGE (760 × 520)                        │
    │ ~~~~~~ (teal rule)         │   beats 1–2: the lab scene, stepped with → │
    │                            │   beat 3: cross-fades to the architecture  │
    │ CONCEPT · DON              │   diagram, lit parts dark, rest at 20%     │
    │ One node coordinates …     │                                            │
    │ OPTIONS · DON              │                                            │
    │ Bully · Ring · Raft        │                                            │
    │ WHAT WE USE · CORDERO      │                                            │
    │ Raft: majority commit …    │                                            │
    │ → STEP THE ELECTION (hint) │                                            │
    └────────────────────────────┴────────────────────────────────────────────┘
      text column 400 px          gap 32 px    stage 760 px      footer 40 px
```

- **Text column left, stage right** (about 35 / 65). One visual at a time on the
  stage, so the lab scene and the diagram each get the full 760 px instead of
  sharing it.
- **The beat labels name the speaker** (`CONCEPT · DON`,
  `WHAT WE USE · CORDERO`). The room sees the hand-off, and so do the
  presenters.
- **Hint line** in label style at the bottom of the column says what the next
  keypress does (`→ STEP THE ELECTION`, `→ WHAT WE USE`). It fades out on the
  last beat.
- The "what we use" beat gets a 4 px teal bar on its left when shown — the only
  teal on the slide apart from the title rule.

## Motion

| Change                            | Duration                | Curve                      |
| --------------------------------- | ----------------------- | -------------------------- |
| Beat appears (rise 8 px + fade)   | 250 ms                  | `cubic-bezier(.2,.7,.2,1)` |
| Diagram part lit / unlit          | 300 ms                  | same                       |
| Stage cross-fade, scene → diagram | 300 ms                  | same                       |
| Slide transition (Reveal fade)    | ~800 ms                 | Reveal default             |
| Lab scene steps                   | the engine's own timing | —                          |

`prefers-reduced-motion`: no rise, no cross-fade animation, opacity changes are
instant. Lab scenes already honor it.

## Chrome

- Footer pills (Desiree's pattern): left `TCSS 558 · okf-memory-rs`, right the
  slide number and the timer, each a white pill with purple text and a gold-500
  hairline border, so they read on paper, night and art alike.
- Reveal's arrows stay; the progress bar is teal.

## Squint test target

Blur a screenshot: on beats 1–2 the stage reads first, the title second; on beat
3 the lit diagram parts read first, the "what we use" beat second. Anything else
that stands out is a finding.
