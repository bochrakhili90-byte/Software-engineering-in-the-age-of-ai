# Link Shortener

This FastAPI service creates short codes for HTTP(S) URLs, redirects visits, and reports visit counts. SQLite is local to the app; no external services are required.

## Where to work
- `main.py`: routes, database initialization, and Base62 encoding.
- `tests/`: API behavior tests and temporary SQLite fixtures.
- `docs/TASKS.md`: allowed feature choices.
- `README.md`: setup, run commands, and example requests.

## Install, run, test
From this project directory:
- `python -m pip install -r requirements.txt`
- `python -m uvicorn main:app --reload`
- `python -m pytest -q`

## Boundaries
Keep the single-service FastAPI and SQLite design. No authentication, frontend, hosting, or additional services are needed for this assignment. Keep HTTP status codes and response shapes compatible unless the chosen task says otherwise. Preserve existing stored links when changing the schema and use parameterized SQL.

## Change workflow
Read the task and affected code first. Describe the expected behavior and affected files. Write a failing behavior test, implement the smallest change, run the entire test suite, and report any remaining risk. Use the `implement-link-feature` skill for this sequence. Follow `tests/AGENTS.md` when editing tests.
