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

- **`default`** (feature `okf`): `okf-agent-memory` (>=0.6.0,<0.7), which
  installs a binary named `okf`. Check it with `pixi run okf version`.

## Tasks

- `memory-validate`: `okf validate knowledge --strict --drift`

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
