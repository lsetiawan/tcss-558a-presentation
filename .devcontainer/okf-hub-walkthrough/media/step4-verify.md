## Real pass/fail before you start

The button runs `pixi run hub-verify` in a terminal. It checks:

- that there is a hub URL and a code (from `pixi run hub-login` or the
  Codespaces secrets),
- that `.mcp.json` exists,
- that the hub answers `/healthz`,
- that the hub accepts your code and lists its `okf_*` MCP tools.

Every ✗ comes with the next thing to try, usually `pixi run hub-login`.

Run it again anytime:

```bash
pixi run hub-verify
```
