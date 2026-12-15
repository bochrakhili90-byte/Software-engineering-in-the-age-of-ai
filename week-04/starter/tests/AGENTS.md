# API test guidance

Applies only to files under `tests/`.

- Exercise the public HTTP API through FastAPI's TestClient.
- Include success and a failure or boundary case for each new behavior.
- Give each test independent database state; do not assume short codes or test order.
- Assert response status, relevant fields, and redirect location instead of private implementation details.
- For migration behavior, construct legacy state explicitly and check the result through HTTP.
