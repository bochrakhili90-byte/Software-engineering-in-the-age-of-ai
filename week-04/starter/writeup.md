# Week 4: Structuring a Repo for Agents

## Repository-wide guidance

The root `AGENTS.md` explains what the link shortener does, where the FastAPI routes and SQLite setup live, where the behavioral tests and task list are, and which commands install, run, and verify the app. It also sets boundaries: keep the single-service design, avoid unrelated infrastructure, preserve existing response behavior, and use parameterized SQL. This information belongs at the root because changes to any part of the app need the same map and the same basic expectations. The file stays short enough to read before a small edit.

## Scoped guidance

`tests/AGENTS.md` applies to changes inside `tests/`. It asks for public HTTP behavior tests with isolated database state, coverage of success and failure, and assertions on externally observable behavior. It doesn't apply to a documentation-only change or require every task to carry detail about test fixtures. The original three tests moved into that directory with their behavior intact. Codex's directory instructions associate the root instructions with work from this project and the more specific test guidance with the test subtree.

## Reusable procedure and tool mapping

The `implement-link-feature` skill is in `.agents/skills/implement-link-feature/SKILL.md`. With the starter directory as the project workspace and the skill discovered, a Codex session can select it with `$implement-link-feature`; the file can also be read and followed directly. The procedure starts with the task and relevant guidance, maps the affected API and tests, adds a failing behavior test, implements the smallest fix, then runs the entire suite and reports remaining risks. This run followed that checklist directly; it does not claim that a separate Codex skill-picker session was recorded.

## Plan, implementation and verification

The plan selected only the click counter. Reading the starter showed that changing the table definition alone would not update an existing SQLite file. The solution initializes the counter at zero on new links and adds the column if an older database lacks it. It increments visits inside the redirect transaction so simultaneous updates don't overwrite each other. The stats endpoint only reads, while unknown codes return 404. The original shortening and redirect contract remains unchanged.

Before implementation, two behavior tests failed because the stats endpoint was missing. After implementation the full suite passed six tests. Verification covers existing behavior, separate counters, repeated reads that do not increment counts, missing codes, and retaining a legacy link across repeated initialization. SQLite stores successful redirect requests, not visits confirmed by the destination site, and earlier visits cannot be recovered.

## Personal reflection

[Bochra: add your own takeaway about which repository guidance made the agent's work easier and what you would change in a future project.]
