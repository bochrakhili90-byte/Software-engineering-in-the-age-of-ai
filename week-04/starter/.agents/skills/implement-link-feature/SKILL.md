---
name: implement-link-feature
description: Implement one task from docs/TASKS.md in the FastAPI link shortener using behavioral tests first.
---

1. Read the selected task, the root AGENTS.md, and any applicable scoped instructions.
2. Inspect the related route, database setup, and existing API tests.
3. State the expected behavior, response shape, error case, and affected files.
4. Add a failing behavior test covering the new feature; run it and record the actual result.
5. Implement the smallest change. Preserve existing data and unrelated API behavior.
6. Run `python -m pytest -q`, not just the new test. Investigate failures rather than weakening assertions.
7. Summarize the change, what you verified, and any remaining risks.
