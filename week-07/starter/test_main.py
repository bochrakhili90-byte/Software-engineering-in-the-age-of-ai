from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_search_books():
    r = client.get("/books", params={"q": "Python"})
    assert r.status_code == 200
    assert any("Python" in b["title"] for b in r.json())


def test_get_book():
    r = client.get("/books/1")
    assert r.status_code == 200
    assert "title" in r.json()


def test_add_and_list_reviews():
    client.post("/reviews", json={"book_id": 1, "text": "Great read"})
    r = client.get("/reviews/1")
    assert r.status_code == 200
    assert "Great read" in r.json()


def test_missing_search_term():
    response = client.get("/books", params={"q": "A very uncommon title"})
    assert response.status_code == 200
    assert response.json() == []


def test_summary_with_benign_review(monkeypatch):
    import main

    class ModelResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {"response": "A helpful book for new programmers."}

    def post(url, *, json, timeout):
        assert json["prompt"] == "This book was excellent for beginners."
        assert json["system"]
        assert timeout > 0
        return ModelResponse()

    monkeypatch.setattr(main.requests, "post", post)
    response = client.post(
        "/summarize-review", json={"text": "This book was excellent for beginners."}
    )
    assert response.status_code == 200
    assert response.json() == {"summary": "A helpful book for new programmers."}


def test_model_timeout_returns_generic_error(monkeypatch):
    import main

    def post(*args, **kwargs):
        raise main.requests.Timeout("internal diagnostic")

    monkeypatch.setattr(main.requests, "post", post)
    response = client.post("/summarize-review", json={"text": "A good book."})
    assert response.status_code == 503
    assert response.json() == {"detail": "Review summary unavailable"}


def test_reviews_frontend_served():
    response = client.get("/static/index.html")
    assert response.status_code == 200
    assert "<h1>Reviews</h1>" in response.text
    assert "paragraph.textContent = text" in response.text


def test_review_summary_rejects_empty_text():
    response = client.post("/summarize-review", json={"text": ""})
    assert response.status_code == 422
