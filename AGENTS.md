# AGENTS.md

Guidance for AI assistants (Claude Code, Codex, Cursor, Copilot, Gemini CLI, and
any other agent harness) working with this repository.

This file is the entry point and is deliberately short. Detailed rules live
under [`.agents/rules/`](.agents/rules/). Read the one whose trigger matches
your task.

## Non-negotiables

1. **Pixi is the only package manager.** Never invoke `pip`, `conda`, or `venv`
   directly. Run `pixi install` before any other Pixi command.
2. **Verify before you claim.** Don't report work as done without running the
   check and reading its output.
3. **Change surgically.** Every changed line must trace to the request.
4. **Ask instead of assuming.** If a request has more than one reading, say so
   before implementing.
5. **Project memory lives in the `knowledge/` OKF bundle.** Record and recall
   project facts there with `pixi run okf`, not in a harness's private memory.
   See [`.agents/rules/project-memory.md`](.agents/rules/project-memory.md).

## Rule Index

| Rule file                                                  | Load when                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------ |
| [pixi-environments.md](.agents/rules/pixi-environments.md) | Running any command, adding a dependency, or editing `pixi.toml`   |
| [project-memory.md](.agents/rules/project-memory.md)       | Saving, updating, or recalling anything about the course or talk   |
