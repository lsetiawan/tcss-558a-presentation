## Everyone edits one concept

This is the point of the talk: concurrent writers, and no lost writes.

Everyone edits the same lecture concept, `session-005/concurrent-writes`, at the
same time. Have everyone send this together, each with their own sentence:

```text
Use okf_show on session-005/concurrent-writes and note its version. Then
use okf_update on it with base_version set to that version and description
set to: "<your one-sentence definition of concurrent writes>". Report the
status the hub returns.
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step10-collide.md%22%2C1%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step10-collide.md%22%2C1%5D)

Everyone starts from the same version, so the edits are concurrent writes
themselves: none could have affected the others. Watch the statuses:

- One edit to the description is **applied**.
- The others edited the same field from the same base, so the hub keeps each of
  them as a **conflict** record instead of dropping it. The current concept
  stays intact.

Then ask:

```text
Use okf_conflicts to list the open conflicts on session-005/concurrent-writes
and show me whose edits are waiting. Then show me what the lectures say in
session-003/conflicts-dont-always-need-resolving.
```

[📋 Copy prompt](command:okf-hub-walkthrough.copyPrompt?%5B%22step10-collide.md%22%2C2%5D)
·
[▶ Send to Chat](command:okf-hub-walkthrough.sendPrompt?%5B%22step10-collide.md%22%2C2%5D)

Every attendee's sentence is still there, and `okf_resolve` can settle each one.
Compare that with plain files, where the last writer silently wins.
