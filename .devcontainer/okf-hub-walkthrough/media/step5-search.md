## Read the shared memory

Paste this into Copilot Chat (Agent mode):

```text
Use the okf-hub tools to search the shared memory for "okf-memory-rs".
Show me the top results, then open the most relevant concept and summarize it.
```

Copilot calls `okf_search` and then `okf_show`. It asks before running each tool
the first time; allow it. The answer should quote concepts from the hub's
bundle, not from this repository.
