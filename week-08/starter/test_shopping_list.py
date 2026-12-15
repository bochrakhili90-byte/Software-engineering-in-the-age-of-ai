import pytest
from fastapi.testclient import TestClient

import main


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "recipes.db")
    main.init_db()
    return TestClient(main.app)


def test_merge_in_requested_order_and_remove_duplicates(client):
    def create(title, ingredients):
        return client.post(
            "/recipes", json={"title": title, "ingredients": ingredients}
        ).json()["id"]

    first = create("Toast", ["bread", "butter", "bread"])
    second = create("Pancakes", ["flour", "butter"])
    response = client.get("/shopping-list", params={"ids": f"{second},{first},{second}"})
    assert response.status_code == 200
    assert response.json() == {"ingredients": ["flour", "butter", "bread"]}


@pytest.mark.parametrize("ids", ["", "1,,2", "one", "0", "-1", "١", "99999999999999999999"])
def test_reject_invalid_ids(client, ids):
    assert client.get("/shopping-list", params={"ids": ids}).status_code == 422


def test_reject_unknown_recipe(client):
    assert client.get("/shopping-list", params={"ids": "1"}).status_code == 404
