# Project Memory (OKF Knowledge Bundle)

**Load when:** saving, updating, or recalling anything about the course, the
final presentation, or this repo: deadlines, decisions, references, or where
things live.

## The Rule

`knowledge/` is an OKF v0.2 bundle and the default home for all project memory.
Don't put project facts in a harness's private memory store (for example, Claude
Code's auto-memory). Keep those stores for personal working preferences.

## Layout

| Section                 | Holds                                          |
| ----------------------- | ---------------------------------------------- |
| `knowledge/references/` | External pointers, such as the course repo     |

Add a section (for example `knowledge/presentation/` for talk decisions) when a
fact doesn't fit an existing one, and link it from `knowledge/index.md`.

## Course memory lives in the private course repo

Course facts (syllabus, final-presentation rules, the okf-memory-rs proposal) are
recorded in the private GitHub repo [cdcore09/tcss-558a](https://github.com/cdcore09/tcss-558a). Read them through the
local checkout at `../tcss-558a/knowledge`, but don't write to
that bundle from this repo:

```bash
pixi run okf search "<query>" ../tcss-558a/knowledge
pixi run okf show course/final-presentation ../tcss-558a/knowledge
```

## Workflow

Use the Pixi-provided CLI (`okf` 0.6.x). A stale global `okf` may be on `PATH`,
so don't call it bare.

```bash
# 1. Search before you create; update instead of duplicating
pixi run okf search "<query>" knowledge
pixi run okf show <section>/<id> knowledge

# 2. Create or update
pixi run okf create <section>/<id> knowledge --type <Fact|Reference> \
  --title "<title>" --desc "<one-line description>" --body "<markdown>"
pixi run okf update <section>/<id> knowledge --desc "<updated description>"

# 3. Link related concepts
pixi run okf relate <src> <tgt> knowledge --desc "<relationship>"

# 4. Validate: 0 errors, 0 broken links, 0 orphans
pixi run memory-validate
```

`create` updates `log.md` and the section's `index.md`. Check both before you
finish.

## Conventions

- Bodies link to related concepts with relative markdown links
  (`[Course repo](course-repo.md)`), not `[[wikilinks]]`.
- Agent writes carry `generated:` provenance. Never set `verified:`; only the
  human does that.
