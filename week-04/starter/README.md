# Starter — Link Shortener

A tiny FastAPI + SQLite service that you will make easier for a coding agent to understand and modify. The application already works; you will add repository guidance, one scoped instruction, one reusable workflow, and complete one feature.

## Setup

```bash
pip install -r requirements.txt
python -m pytest -q          # original and new tests
uvicorn main:app --reload    # http://localhost:8000  (docs at /docs)
```

## Try it

```bash
curl -X POST localhost:8000/shorten -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com"}'
# -> {"code":"b","short_url":"/b"}  then GET localhost:8000/<code> redirects
```

## Files

- `main.py` — the app (`POST /shorten`, `GET /{code}`)
- `tests/` — public API and SQLite migration tests
- `docs/TASKS.md` — choose one feature to implement

See `AGENTS.md` for repository-wide guidance and `tests/AGENTS.md` for test-only rules.

## Visit counts

Request `GET /stats/{code}` to get the original URL and the visit count. A new
short link has zero visits. Successful redirects increment the count; stats
requests do not. Unknown codes return 404.

```bash
curl http://localhost:8000/stats/b
# {"url":"https://example.com","clicks":0}
curl -i http://localhost:8000/b
curl http://localhost:8000/stats/b
# {"url":"https://example.com","clicks":1}
```

On first startup with an older database, existing URLs are kept and their
counters start at zero; historical visits cannot be reconstructed.
