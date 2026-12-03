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
- **The presentation code** from the presenter. The Codespace already points at
  the presentation's hub, `https://tcss558-okf-hub.uwssec.org`.

Steps:

1. Select **Open in GitHub Codespaces** above, then **Create codespace**.
2. Wait for setup to finish. The **okf-memory-rs Hub Demo** walkthrough opens on
   its own (reopen it from **Help > Welcome**).
3. At the **Enter the presentation code** step, type the code the presenter
   shows. Or run it from a terminal:

   ```bash
   pixi run hub-login
   ```

4. Follow the rest of the walkthrough: a hub check, starting the `okf-hub` MCP
   server, reading the shared `demo` bundle of lecture concepts, asking a
   question that Copilot answers from the hub instead of this repo (an
   `AGENTS.md` rule), reading the read-only `reference` bundle, then writing and
   colliding on shared concepts.

Prefer not to type the code in the Codespace? On GitHub's **New with options**
page, fill in the recommended secret `OKF_HUB_TOKEN` (and optionally
`OKF_HUB_BUNDLE`, default `demo`) instead. Set `OKF_HUB_URL` too only to use a
different hub. These secrets take precedence over `hub-login` and the default
URL.

To check the connection from a terminal at any time:

```bash
pixi run hub-verify
```

### How it's wired

- `scripts/hub-login.sh` (`pixi run hub-login`) asks for the code, checks it
  with the hub, and saves it with the URL to `~/.config/okf-hub/hub.env`
  (owner-only, outside the repository).
- `.devcontainer/write-mcp-config.sh` runs on every start and after `hub-login`.
  It writes a gitignored, owner-only `.mcp.json` with one HTTP MCP server,
  `okf-hub`, at `<hub URL>/mcp`. With the `OKF_HUB_TOKEN` secret, the
  Authorization header refers to `${OKF_HUB_TOKEN}`, which Copilot fills in from
  the environment, so the token stays out of files. With a code from
  `hub-login`, the header holds the code itself, because a running VS Code
  server can't pick up a new environment variable.
- `scripts/hub-verify.sh` checks the URL, the code, `/healthz`, and the MCP tool
  list.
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
