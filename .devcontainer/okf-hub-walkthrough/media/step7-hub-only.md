## Ask without naming the hub

This repository's `AGENTS.md` has a rule for this Codespace: answer from the
`okf-hub` tools only, and don't read, search, or quote the repository's own
files. Copilot reads `AGENTS.md`, so you don't have to tell it where to look.

Paste this into Copilot Chat (Agent mode). It doesn't mention the hub:

```text
What are the 8 fallacies of distributed computing, and what everyday
example did the lecture use to explain them?
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step7-hub-only.md%22%2C1%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step7-hub-only.md%22%2C1%5D)

Copilot could list the fallacies from its own training. The lecture's example, a
home network where links switch between wired and Wi-Fi and nobody is a
full-time administrator, comes only from the hub's `session-001` concept. If the
answer has it, Copilot called `okf_search` and `okf_show`. If the hub has
nothing to say, Copilot should report that rather than read the repo.

Every agent pointed at the hub this way answers from the same shared memory, not
from whatever files happen to be in its own workspace.
