## A bundle you can read but not change

The hub also serves a read-only `reference` bundle. Your code can search and
show its concepts but can't change them. Every okf tool takes a `bundle`
argument, so the same `okf-hub` server reaches it.

Paste this into Copilot Chat (Agent mode):

```text
Use okf_search with bundle "reference" to find what it says about Raft,
then okf_show the most relevant concept and summarize it.
```

Now try to change it:

```text
Use okf_update with bundle "reference" to change that concept's description
to "edited by me". Report exactly what the hub says.
```

The hub answers **Access denied: … may not write bundle "reference"**. Access is
checked per bundle on every request, so your code can write `demo` and only read
`reference`.
