# Bookstore: Week 7 defensive remediation

Run this course exercise locally; it is not production-ready.

```sh
python -m pip install -r requirements.txt
python -m pytest -q
uvicorn main:app --reload
```

The API exposes book lookup and plain-text review storage. The review summary
endpoint uses a local Ollama server with `llama3.1:8b`. Application tests stub the
model request, so basic verification does not need a live model. A summary is
untrusted text, not a command or instruction.

See [writeup.md](writeup.md) for the defense changes and verification.

With the server running, open `http://localhost:8000/static/index.html` to
view the review page. See [SUBMISSION.md](SUBMISSION.md) for the scope.
