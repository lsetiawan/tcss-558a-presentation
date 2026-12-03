## Read the shared memory

The `demo` bundle holds the TCSS 558 lecture study guides for sessions 1 to 5,
split into one concept per idea (for example `session-003/lamport-clocks`).

Paste this into Copilot Chat (Agent mode):

```text
Use the okf-hub tools to search the shared memory for "Lamport clock".
Show me the top results, then open the most relevant concept and summarize it.
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step6-search.md%22%2C1%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step6-search.md%22%2C1%5D)

Copilot calls `okf_search` and then `okf_show`. Chats start on Autopilot, so it
runs the tools without asking. The answer should quote the Lecture 03 concept,
including its worked example from Figure 5.7.

Then ask a question that needs more than one concept:

```text
Using the okf-hub tools, find what the lectures say Lamport clocks can't
tell you, and which concept fixes that. Name the concept ids you used.
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step6-search.md%22%2C2%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step6-search.md%22%2C2%5D)

Copilot should search again and open the vector clocks concept alongside the
Lamport one.
