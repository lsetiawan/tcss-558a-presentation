# Pixi Environments & Dependencies

**Load when:** setting up the repo, running any command, adding or changing a
dependency, or editing `pixi.toml`.

Pixi is the only package manager here. Never use conda, pip, or venv directly.

## Setup

```bash
pixi --version   # v0.49.0 or newer
pixi install     # idempotent; run before any other Pixi command
```

## Environments

- **`default`** (features `pre-commit`, `gh-cli`, `okf`): pre-commit (>=4.3.0),
  the GitHub CLI `gh` (>=2.0.0), and `okf-agent-memory` (>=0.6.1,<0.7), which
  installs a binary named `okf`. Check them with `pixi run gh --version` and
  `pixi run okf version`.
- **`presentation`** (feature `presentation`): Python and Node.js for Reveal.js
  decks under `presentations/<deck>/`.
  - `pixi run presentation-serve DECK [--port=N] [--open]` serves the deck at
    `http://127.0.0.1:8558/`, or the next free port.
  - `pixi run presentation-pdf DECK [--open]` prints it to
    `.presentation-build/DECK.pdf` (gitignored) with decktape 3.12.0 at
    1280x720. decktape comes through `npm exec`; it uses local Chrome (or
    `$CHROME_PATH`) and otherwise downloads Chromium.
  - DECK is required. Both tasks run `scripts/presentation.sh`, copied from the
    private course repo `cdcore09/tcss-558a`.

## Tasks

- `pre-commit-install`, `pre-commit`, `pre-commit-all`: see
  [pre-commit-and-quality.md](pre-commit-and-quality.md)
- `memory-validate`: `okf validate knowledge --strict --drift`
- `hub-login`: asks for the presentation code (and hub URL if unset), checks it,
  saves it to `~/.config/okf-hub/hub.env`, and rewrites `.mcp.json`
- `hub-verify`: checks the okf-memory-rs hub (URL, code, health, MCP tools)
- Both back the Codespaces walkthrough; the shared settings logic is in
  `scripts/hub-env.sh`
- `presentation-serve`, `presentation-pdf`: see the `presentation` environment

## Channels

Conda packages resolve from `https://prefix.dev/conda-forge`, the prefix.dev
mirror of conda-forge. It is listed instead of `conda-forge`, not alongside it:
listing both means the anaconda.org copy always wins.

## Adding dependencies

```bash
pixi add <package>                         # conda package, all environments
pixi add --feature <feature> <package>     # scoped to one feature
pixi add --pypi <package>                  # PyPI package
pixi install                               # after any manual pixi.toml edit
```

Put new tools in a feature and add an environment for them in `[environments]`
rather than growing `default`. Check the `pixi.lock` diff for incidental version
bumps before committing.
