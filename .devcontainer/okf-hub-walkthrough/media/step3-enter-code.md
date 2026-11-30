## Type the code

The button runs `pixi run hub-login` in a terminal:

1. If no hub URL is set yet, it asks for the one the presenter shows.
2. It asks for the **presentation code**. Typing doesn't echo.
3. It checks the code with the hub, saves it under `~/.config/okf-hub/` (outside
   the repository), and rewrites `.mcp.json` so Copilot uses it.

Wrong code? It lets you try again. If `okf-hub` was already running, restart it
afterwards: **MCP: List Servers**, pick `okf-hub`, then **Restart**.

Already entered the code as the `OKF_HUB_TOKEN` Codespaces secret? Skip this
step; the secret takes precedence.
