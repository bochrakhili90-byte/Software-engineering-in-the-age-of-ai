import sqlite3

from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


def test_stats_count_redirects_only_and_keep_links_separate():
    url = "https://example.com/first"
    code = client.post("/shorten", json={"url": url}).json()["code"]
    other = client.post("/shorten", json={"url": "https://example.com/other"}).json()["code"]

    response = client.get(f"/stats/{code}")
    assert response.status_code == 200
    assert response.json() == {"url": url, "clicks": 0}

    for _ in range(2):
        redirect = client.get(f"/{code}", follow_redirects=False)
        assert redirect.status_code == 307
        assert redirect.headers["location"] == url

    assert client.get(f"/stats/{code}").json() == {"url": url, "clicks": 2}
    assert client.get(f"/stats/{code}").json()["clicks"] == 2
    assert client.get(f"/stats/{other}").json()["clicks"] == 0


def test_unknown_stats_code_returns_404():
    response = client.get("/stats/missing")
    assert response.status_code == 404
    assert response.json() == {"detail": "unknown code"}


def test_existing_links_are_preserved_when_schema_is_upgraded(tmp_path, monkeypatch):
    db_path = tmp_path / "legacy.db"
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            "CREATE TABLE links (id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "code TEXT UNIQUE, url TEXT NOT NULL)"
        )
        conn.execute("INSERT INTO links (code, url) VALUES (?, ?)", ("old", "https://example.com/old"))

    monkeypatch.setattr(main, "DB_PATH", db_path)
    main.init_db()
    main.init_db()

    assert client.get("/stats/old").json() == {"url": "https://example.com/old", "clicks": 0}
    assert client.get("/old", follow_redirects=False).status_code == 307
    assert client.get("/stats/old").json()["clicks"] == 1
