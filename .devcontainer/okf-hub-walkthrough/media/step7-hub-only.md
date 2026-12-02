## Ask without naming the hub

This repository's `AGENTS.md` has a rule for this Codespace: answer from the
`okf-hub` tools only, and don't read, search, or quote the repository's own
files. Copilot reads `AGENTS.md`, so you don't have to tell it where to look.

Paste this into Copilot Chat (Agent mode). It doesn't mention the hub:

```text
What is okf-memory-rs, and what problem does it solve?
```

Copilot should call `okf_search` and `okf_show` and answer from the hub's
bundle, even though this repository holds the slides on the same topic. If the
hub has nothing to say, Copilot should report that rather than read the repo.

Every agent pointed at the hub this way answers from the same shared memory, not
from whatever files happen to be in its own workspace.
