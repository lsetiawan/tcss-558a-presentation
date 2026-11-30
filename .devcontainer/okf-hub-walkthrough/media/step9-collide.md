## Everyone edits one concept

This is the point of the talk: concurrent writers, and no lost writes.

The presenter names one shared concept (for example `facts/whiteboard`). Have
everyone send this at the same time, each with their own sentence:

```text
Use okf_show on facts/whiteboard and note its version. Then use okf_update
on it with base_version set to that version and description set to:
"<your one-sentence take>". Report the status the hub returns.
```

Everyone starts from the same version, so the edits overlap. Watch the statuses:

- One edit to the description is **applied**.
- The others edited the same field from the same base, so the hub keeps each of
  them as a **conflict** record instead of dropping it. The current concept
  stays intact.

Then ask:

```text
Use okf_conflicts to list the open conflicts on facts/whiteboard and show
me whose edits are waiting.
```

Every attendee's sentence is still there, and `okf_resolve` can settle each one.
Compare that with plain files, where the last writer silently wins.
