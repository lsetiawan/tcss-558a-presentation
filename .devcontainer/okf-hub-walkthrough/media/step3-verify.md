## Real pass/fail before you start

The button runs `pixi run hub-verify` in a terminal. It checks:

- that `OKF_HUB_URL` and `OKF_HUB_TOKEN` are set,
- that `.mcp.json` exists,
- that the hub answers `/healthz`,
- that your token is accepted and the hub lists its `okf_*` MCP tools.

Every ✗ comes with the next thing to try. Secrets added after the Codespace was
created only take effect after a restart (Command Palette: **Codespaces: Stop
Current Codespace**, then reopen it).

Run it again anytime:

```bash
pixi run hub-verify
```
