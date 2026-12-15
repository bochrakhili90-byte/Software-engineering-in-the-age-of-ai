# Week 9: Generate and Critique

## Generation
The course starter prompt was adapted to request one standalone Event RSVP app with Express, persistent JSON-file storage, and no hosted dependencies. The exact text is in [PROMPT.md](PROMPT.md). One prompt produced one build in [Bolt](https://bolt.new/~/sb1-zwxj5dga); there were no follow-up prompts. The two changes below were made by hand in the exported source.

## What the generator got right
The generated build already supported event CRUD, yes/no RSVP with email validation, refusal of new yes responses at capacity, and persistent storage. The original build passed four independent checks for those features.

## Two issues verified and fixed

| Issue | Original observation | Manual fix | Verified result |
| --- | --- | --- | --- |
| Capacity edits could leave an event overbooked | With two confirmed attendees, editing capacity to one returned HTTP 200 and accepted the edit. | Reject an edit below the existing confirmed count before writing any changes. Return an inline capacity error. | HTTP 400, a capacity-specific message, and the original capacity of two is preserved. |
| Restart undid an intentional empty event list | Deleting all events and restarting created two demo events again. | Only seed demo events when the database file does not exist. Preserve an existing empty database. | The event list stays empty after restarting. |

## Verification
Run `npm ci` and `npm test`. The same six tests ran against both versions: the original passed four and failed two; the final code passed all six. Tests cover local HTTP serving, event CRUD, field validation, yes/no and full-capacity behavior, restart persistence, and both regression cases. No real RSVP data was used.

## Reflection on the workflow
Generation got the first full-stack version running faster than building every route and screen by hand, but it left two important rules untested. The small manual fixes were easier to verify because the exported architecture was simple. A self-improving version could first break durable state during startup or violate an invariant after updating an event. I would require regression tests against disposable data and human approval before merging any automated change to storage or booking rules.
