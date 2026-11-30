# tcss-558a-demo

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/lsetiawan/tcss-558a-presentation)

The TCSS 558 final presentation on okf-memory-rs, and a GitHub Codespace for
trying it: GitHub Copilot Chat connects to a shared okf-memory-rs hub over MCP,
and everyone in the room reads and writes the same memory.

## Try the hub demo in Codespaces

You need:

- **A GitHub account with GitHub Copilot.** Copilot Free, Pro, and the free
  education plan all work. Models and usage come from your own Copilot plan;
  there is no other gateway or API key. If your organization manages your
  Copilot seat, its policy must allow MCP servers.
- **The hub URL and a token** from the presenter.

Steps:

1. Select **Open in GitHub Codespaces** above. On the create page, fill in the
   recommended secrets:

   | Secret           | Value                                         |
   | ---------------- | --------------------------------------------- |
   | `OKF_HUB_URL`    | The hub's base URL, for example `https://...` |
   | `OKF_HUB_TOKEN`  | Your bearer token                             |
   | `OKF_HUB_BUNDLE` | Optional; defaults to `demo`                  |

   You can also add them later under GitHub **Settings > Codespaces > Secrets**
   for this repository, then restart the Codespace.

2. Wait for setup to finish. The **okf-memory-rs Hub Demo** walkthrough opens on
   its own (reopen it from **Help > Welcome**). It takes you through Agent mode,
   a hub check, starting the `okf-hub` MCP server, and reading, writing, and
   colliding on shared concepts.

To check the connection from a terminal at any time:

```bash
pixi run hub-verify
```

### How it's wired

- `.devcontainer/write-mcp-config.sh` runs on every start and writes a
  gitignored `.mcp.json` with one HTTP MCP server, `okf-hub`, at
  `$OKF_HUB_URL/mcp`. Its headers refer to `${OKF_HUB_TOKEN}` and
  `${OKF_HUB_BUNDLE:-demo}`, which Copilot fills in from the Codespace's
  environment, so the token is never written to a file.
- `scripts/hub-verify.sh` checks the secrets, `/healthz`, the token, and the MCP
  tool list.
- `.devcontainer/okf-hub-walkthrough/` is the walkthrough extension, built and
  installed by `.devcontainer/install-walkthrough.sh` when VS Code attaches.

The layout follows
[uw-ssec/llmoxie-rse-sandbox](https://github.com/uw-ssec/llmoxie-rse-sandbox),
without its model gateway.

### Running the hub (presenter)

The hub and its demo bundle are deployed separately, from the private course
repo `cdcore09/tcss-558a`. This Codespace only needs the hub to:

- accept bearer tokens (`okf-hub --tokens <tokens.json>`), with one token per
  attendee and a `write` grant on the demo bundle;
- be reachable over HTTPS from Codespaces, with MCP at `/mcp` and `/healthz`
  answering `ok`.

## Presentation

See [`presentations/okf-memory-rs/`](presentations/okf-memory-rs/README.md):

```bash
pixi run presentation-serve okf-memory-rs
pixi run presentation-pdf okf-memory-rs
```
