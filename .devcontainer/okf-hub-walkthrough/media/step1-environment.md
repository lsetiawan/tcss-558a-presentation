## You're already set up

Creating the Codespace did the setup:

- **GitHub Copilot Chat**, signed in with your own GitHub account. Models and
  usage come from your Copilot plan (Free, Pro, or education). There is no
  separate gateway or API key.
- **`.mcp.json`**, written from your `OKF_HUB_URL` Codespaces secret. It tells
  Copilot about one MCP server, `okf-hub`, at `<OKF_HUB_URL>/mcp`. Your token
  stays in the `OKF_HUB_TOKEN` secret: the file only refers to it, so it is
  never written to disk.
- **Pixi tools** for the hub check in step 3.

The hub itself runs elsewhere and is shared by everyone in the demo. All of you
read and write the same bundle (`demo` unless `OKF_HUB_BUNDLE` says otherwise).

Nothing to do here. Check the step off.
