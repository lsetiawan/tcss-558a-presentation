---
type: Reference
title: "TCSS 558 course repo (cdcore09/tcss-558a, private)"
description: "Course facts, final-presentation rules, the okf-memory-rs proposal, and an earlier Reveal.js deck live in the private GitHub repo cdcore09/tcss-558a and its knowledge/ bundle."
generated: { by: agent/cli, at: "2026-11-30T00:37:46Z" }
status: stable
---

The coursework repo is the **private** GitHub repo [cdcore09/tcss-558a](https://github.com/cdcore09/tcss-558a). You need collaborator access to clone or browse it. Your personal fork is `lsetiawan/tcss-558a`, and the local checkout lives next to this repo at `../tcss-558a`.

Its `knowledge/` OKF bundle holds the course facts. From here, read it through the local checkout, and don't write to it:

```bash
pixi run okf search "<query>" ../tcss-558a/knowledge
pixi run okf show course/final-presentation ../tcss-558a/knowledge
```

Relevant concepts there:

- `course/final-presentation`: format, grading weight, and oral-question rules for the talk.
- `course/project-proposal`: the okf-memory-rs proposal, which the talk must cover at minimum.
- `course/syllabus`: schedule and grading.

That repo also has a Reveal.js deck under `presentations/okf-memory-rs/` and a `presentation` Pixi environment for serving decks and exporting them to PDF.
