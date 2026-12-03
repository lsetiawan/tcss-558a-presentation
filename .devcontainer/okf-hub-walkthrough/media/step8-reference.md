## A bundle you can read but not change

The hub also serves a read-only `reference` bundle. Your code can search and
show its concepts but can't change them. Every okf tool takes a `bundle`
argument, so the same `okf-hub` server reaches it.

Paste this into Copilot Chat (Agent mode):

```text
Use okf_search with bundle "reference" to find what it says about Raft,
then okf_show the most relevant concept and summarize it.
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step8-reference.md%22%2C1%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step8-reference.md%22%2C1%5D)

Now try to change it:

```text
Use okf_update with bundle "reference" to change that concept's description
to "edited by me". Report exactly what the hub says.
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step8-reference.md%22%2C2%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step8-reference.md%22%2C2%5D)

The hub answers **Access denied: … may not write bundle "reference"**. Access is
checked per bundle on every request, so your code can write `demo` and only read
`reference`.
