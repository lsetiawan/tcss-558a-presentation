# Repository Map

**Load when:** you need to know what this repository is, where a file lives, or
what CI runs against it.

## Repository Overview

This repo holds the TCSS 558 (UW Tacoma, Applied Distributed Computing, AU 2026)
final presentation: Reveal.js decks under `presentations/`, the Pixi tooling to
serve and print them, and an OKF project-memory bundle. Course materials and
course memory live in the private course repo `cdcore09/tcss-558a`, not here.

- **Languages:** HTML, CSS, JavaScript (decks); TOML, YAML, Markdown (config)
- **Build System:** Pixi (v0.49.0+)
- **Platform:** macOS (osx-arm64) and Linux (linux-64, linux-aarch64)

## Project Structure & Key Files

```
.
├── .devcontainer/               # Codespaces: pixi image, .mcp.json writer, hub walkthrough extension
├── .agents/
│   ├── rules/                   # On-demand rules referenced by AGENTS.md
│   └── skills/                  # User-invocable skills (/commit, /create-pr, /okf-memory, ...)
├── .claude/
│   └── skills -> ../.agents/skills  # Symlink so Claude Code discovers the skills
├── .github/
│   ├── pull_request_template.md # PR template (requires pre-commit checks)
│   └── ISSUE_TEMPLATE/          # Issue forms (bug, feature)
├── .vscode/tasks.json           # hub-login and verify-hub tasks, used by the walkthrough
├── knowledge/                   # OKF project memory, managed by the okf CLI (okf-memory skill)
├── presentations/
│   └── okf-memory-rs/           # Reveal.js deck copied from cdcore09/tcss-558a
│       └── assets/vendor/       # Unmodified reveal.js and rough.js (excluded from pre-commit)
├── scripts/
│   ├── hub-env.sh               # Hub URL/code settings shared by the hub scripts
│   ├── hub-login.sh             # Backs the hub-login task (enter the presentation code)
│   ├── hub-verify.sh            # Backs the hub-verify task
│   └── presentation.sh          # Backs the presentation-serve and presentation-pdf tasks
├── .pre-commit-config.yaml      # Pre-commit hook configuration
├── .secrets.baseline            # detect-secrets baseline
├── pixi.toml                    # **PRIMARY CONFIG**: Dependencies, tasks, features
├── pixi.lock                    # Lock file (auto-generated, don't manually edit)
├── AGENTS.md                    # Entry point for AI assistants
├── AI_POLICY.md                 # AI disclosure and Assisted-by trailer policy
├── CLAUDE.md                    # Points Claude Code at AGENTS.md (@AGENTS.md)
└── README.md                    # Project readme
```

Local PDF renders go to `.presentation-build/` (gitignored). In a Codespace,
`.mcp.json` is generated (by `pixi run hub-login` or from the `OKF_HUB_*`
secrets) and is gitignored too.

## Codespaces hub demo

The Codespace connects GitHub Copilot Chat to an okf-memory-rs hub that is
deployed separately. Copilot is the only AI tool; it uses each attendee's own
Copilot plan. The README's "Try the hub demo in Codespaces" section is the user
guide, and its "How it's wired" section lists the moving parts.

## Continuous Integration & Validation

There are no GitHub Actions workflows. Checks run locally through
`pixi run pre-commit-all` (see
[pre-commit-and-quality.md](pre-commit-and-quality.md)). The `zizmor` hook only
looks at `.github/workflows/` and `.github/actions/`, so it is skipped until a
workflow is added.

**Pre-commit.ci Integration:** The `.pre-commit-config.yaml` includes a `ci:`
section for https://pre-commit.ci. It does nothing unless the app is enabled on
the repository.
