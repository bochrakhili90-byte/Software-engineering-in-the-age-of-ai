import pytest
from fastapi.testclient import TestClient

import main


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "recipes.db")
    main.init_db()
    with TestClient(main.app) as test_client:
        yield test_client


def test_scaled_recipe_preserves_stored_recipe(client):
    original = client.post(
        "/recipes", json={"title": "Bread", "ingredients": ["200 g flour", "1.5 tsp salt", "water to taste", "1e3 g seeds"]}
    ).json()
    route = f"/recipes/{original['id']}"
    response = client.get(route + "/scaled", params={"factor": 0.5})
    assert response.status_code == 200
    assert response.json()["ingredients"] == ["100 g flour", "0.75 tsp salt", "water to taste", "1e3 g seeds"]
    assert client.get(route + "/scaled", params={"factor": 2}).json()["ingredients"][:2] == ["400 g flour", "3 tsp salt"]
    assert client.get(route).json() == original


@pytest.mark.parametrize("factor", ["0", "-1", "not-a-number", "inf", "nan"])
def test_scaled_recipe_rejects_invalid_factor(client, factor):
    original = client.post("/recipes", json={"title": "Bread"}).json()
    response = client.get(f"/recipes/{original['id']}/scaled", params={"factor": factor})
    assert response.status_code == 422


def test_scaled_recipe_not_found(client):
    assert client.get("/recipes/999999/scaled?factor=2").status_code == 404


def test_scaled_recipe_rejects_overflow(client):
    original = client.post(
        "/recipes", json={"title": "Bread", "ingredients": ["200 g flour"]}
    ).json()
    response = client.get(f"/recipes/{original['id']}/scaled", params={"factor": "1e308"})
    assert response.status_code == 422
