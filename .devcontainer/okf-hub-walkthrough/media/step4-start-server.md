## Start `okf-hub`

1. Open `.mcp.json` with the button. Above the `okf-hub` entry, select
   **Start**. You can also run **MCP: List Servers** from the Command Palette,
   pick `okf-hub`, and start it there.
2. If VS Code asks whether to trust the server, check that the URL is the demo
   hub and allow it.
3. In Copilot Chat (Agent mode), open the tools picker next to the input box.
   You should see `okf-hub` with nine tools: `okf_search`, `okf_show`,
   `okf_create`, `okf_update`, `okf_relate`, `okf_delete`, `okf_validate`,
   `okf_conflicts`, and `okf_resolve`.

If the server fails to start, run the hub check from step 3 first. To see the
server's log, use **MCP: List Servers**, pick `okf-hub`, then **Show Output**.
