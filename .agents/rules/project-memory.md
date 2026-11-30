# Project Memory (OKF Knowledge Bundle)

**Load when:** saving, updating, or recalling anything about the course, the
final presentation, or this repo: deadlines, decisions, references, or where
things live.

## The Rule

`knowledge/` is an OKF v0.2 bundle and the default home for all project memory.
Don't put project facts in a harness's private memory store (for example, Claude
Code's auto-memory). Keep those stores for personal working preferences.

## Layout

Concept areas follow the `okf-memory` skill (`decisions`, `architecture`,
`facts`, `requirements`, `bugs`), plus one area this repo already uses:

| Area                    | Holds                                      |
| ----------------------- | ------------------------------------------ |
| `knowledge/references/` | External pointers, such as the course repo |

Create an area the first time a concept needs it, and link it from
`knowledge/index.md`.

## Course memory lives in the private course repo

Course facts (syllabus, final-presentation rules, the okf-memory-rs proposal)
are recorded in the private GitHub repo
[cdcore09/tcss-558a](https://github.com/cdcore09/tcss-558a). Read them through
the local checkout at `../tcss-558a/knowledge`, but don't write to that bundle
from this repo:

```bash
pixi run okf search "<query>" ../tcss-558a/knowledge
pixi run okf show course/final-presentation ../tcss-558a/knowledge
```

## Workflow

Follow the [`okf-memory` skill](../skills/okf-memory/SKILL.md): search before
you create, update instead of duplicating, link each new concept, and finish
with `pixi run okf validate --strict --drift` (also `pixi run memory-validate`).
Use the Pixi-provided `okf`; a stale global `okf` may be on `PATH`, so don't
call it bare.
