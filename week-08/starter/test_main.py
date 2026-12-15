from fastapi.testclient import TestClient
import main

from main import app

client = TestClient(app)


def test_create_and_get_recipe():
    r = client.post(
        "/recipes",
        json={"title": "Pancakes", "ingredients": ["flour", "milk"], "tags": ["breakfast"]},
    )
    assert r.status_code == 200
    rid = r.json()["id"]
    r2 = client.get(f"/recipes/{rid}")
    assert r2.status_code == 200
    assert r2.json()["title"] == "Pancakes"
    assert r2.json()["tags"] == ["breakfast"]


def test_list_recipes():
    client.post("/recipes", json={"title": "Toast"})
    r = client.get("/recipes")
    assert r.status_code == 200
    assert any(rec["title"] == "Toast" for rec in r.json())


def test_unknown_recipe_404():
    r = client.get("/recipes/99999")
    assert r.status_code == 404


def test_list_recipes_filters_exact_tag(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "recipes.db")
    main.init_db()
    matching = client.post(
        "/recipes", json={"title": "Soup", "tags": ["week8-filter", "dinner"]}
    ).json()
    client.post("/recipes", json={"title": "Other", "tags": ["week8-filter-extra"]})
    response = client.get("/recipes", params={"tag": "week8-filter"})
    assert response.status_code == 200
    assert response.json() == [matching]
    assert client.get("/recipes", params={"tag": "week8-filter-missing"}).json() == []
