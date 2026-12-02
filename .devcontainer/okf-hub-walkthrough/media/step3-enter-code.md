## Type the code

The button runs `pixi run hub-login` in a terminal:

1. It asks for the **presentation code**. Typing doesn't echo. The hub URL is
   already set to `https://tcss558-okf-hub.uwssec.org`.
2. It checks the code with the hub, saves it under `~/.config/okf-hub/` (outside
   the repository), and rewrites `.mcp.json` so Copilot uses it.

Wrong code? It lets you try again. If `okf-hub` was already running, restart it
afterwards: **MCP: List Servers**, pick `okf-hub`, then **Restart**.

Already entered the code as the `OKF_HUB_TOKEN` Codespaces secret? Skip this
step; the secret takes precedence.
