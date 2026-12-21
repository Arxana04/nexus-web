import os

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.rows import dict_row

from access import database
from main import app

TOKEN = "test-" * 8


@pytest.fixture
def client(monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("EDITOR_READ_ONLY", raising=False)
    monkeypatch.setenv("ALLOW_LOCAL_TOKEN", "1")
    monkeypatch.setenv("ADMIN_TOKEN", TOKEN)
    with (
        psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as db,
        db.transaction(force_rollback=True),
    ):
        app.dependency_overrides[database] = lambda: db
        try:
            with TestClient(app, client=("127.0.0.1", 5000)) as api:
                yield api
        finally:
            app.dependency_overrides.clear()
