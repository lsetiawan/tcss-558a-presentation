# AGENTS.md

Guidance for AI assistants (Claude Code, Codex, Cursor, Copilot, Gemini CLI, and
any other agent harness) working with this repository.

**This file is the entry point and is deliberately short.** It carries only what
every agent needs before doing anything. Detailed rules and conventions live as
separate files under [`.agents/rules/`](.agents/rules/) and are loaded on demand
— read the one whose trigger matches your current task, not all of them.
User-invocable skills (`commit`, `create-pr`, `okf-memory`, ...) live under
[`.agents/skills/`](.agents/skills/); `.claude/skills` is a symlink to it.

## Codespaces demo: answer from the okf-hub only

When you run in a GitHub Codespace (`CODESPACES=true`) with the `okf-hub` MCP
server connected, you are part of the live okf-memory-rs demo. There, this
section overrides the rest of this file:

- **Retrieve information only through the `okf-hub` tools** (`okf_search`,
  `okf_show`, and the rest). Use the `bundle` argument to pick a bundle (`demo`
  by default, or `reference`, which is read-only).
- **Don't read, search, or quote anything in this repository** to answer a
  question. That includes `knowledge/`, `presentations/`, `.devcontainer/`, and
  the rule files. The point of the demo is that the answer comes from the shared
  hub.
- If the hub has no answer, or a tool fails, report exactly what the hub
  returned. Don't fall back to the repo files.
- Write to shared memory with `okf_create` / `okf_update` on the hub, not with
  `pixi run okf` (Non-negotiable 6 doesn't apply here).

## Non-negotiables

These apply to every task, in every session:

1. **Pixi is the only package manager.** Never invoke `pip`, `conda`, or `venv`
   directly. Run `pixi install` before any other Pixi command.
2. **Verify before you claim.** Never report work as complete, fixed, or passing
   without having run the check and read its output. The minimum gate here is
   `pixi run pre-commit-all`.
3. **Change surgically.** Every changed line must trace directly to the request.
   Don't refactor, reformat, or "improve" adjacent code you weren't asked to
   touch.
4. **Ask instead of assuming.** If the request has multiple readings or
   something is unclear, stop and name it — before implementing, not after.
5. **Never open a PR** without working through
   [`.agents/rules/contribution-discipline.md`](.agents/rules/contribution-discipline.md)
   in full, including human review of the complete diff.
6. **Project memory lives in the `knowledge/` OKF bundle.** Record and recall
   project facts there with `pixi run okf` (the `okf-memory` skill), not in a
   harness's private memory — see
   [`.agents/rules/project-memory.md`](.agents/rules/project-memory.md).

## Rule Index

Load the rule file whose trigger matches what you are about to do.

| Rule file                                                                      | Load when                                                                                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| [working-agreement.md](.agents/rules/working-agreement.md)                     | Starting any implementation, refactor, or bugfix — the behavioral baseline                  |
| [contribution-discipline.md](.agents/rules/contribution-discipline.md)         | About to commit, open a PR, or asked to "contribute" / "fix some issues"                    |
| [pixi-environments.md](.agents/rules/pixi-environments.md)                     | Running any command, adding a dependency, or editing `pixi.toml`                            |
| [pre-commit-and-quality.md](.agents/rules/pre-commit-and-quality.md)           | Committing, preparing a PR, or claiming checks pass                                         |
| [repository-map.md](.agents/rules/repository-map.md)                           | You need to know what this repo is, where a file lives, or what CI runs                     |
| [project-memory.md](.agents/rules/project-memory.md)                           | Saving, updating, or recalling anything about the course, the talk, or this repo            |
| [troubleshooting.md](.agents/rules/troubleshooting.md)                         | A documented command fails or behaves unexpectedly                                          |
| [mkdocs-okf-knowledge-bundle.md](.agents/rules/mkdocs-okf-knowledge-bundle.md) | Setting up mkdocs to render an OKF-managed knowledge bundle in this repo (optional pattern) |

## Provenance

The rules and skills are copied from the private `lsetiawan/project-template`
repo and adapted for this one. Its behavioral and contribution rules are in turn
adapted from two upstream sources:

- [obra/superpowers](https://github.com/obra/superpowers) `CLAUDE.md` — agent
  contribution discipline (`contribution-discipline.md`).
- [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills)
  `CLAUDE.md` — behavioral guidelines that reduce common LLM coding mistakes
  (`working-agreement.md`).

## Trust These Instructions

**Only perform additional searches if:**

- You need information not covered by `AGENTS.md` or `.agents/rules/`
- Instructions appear outdated or produce errors
- You're implementing functionality that changes the build system

For routine tasks (adding files, making changes, running checks), follow these
instructions directly without additional exploration.
