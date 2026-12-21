from unittest.mock import Mock

import pytest

import staging


@pytest.fixture
def upgrade(monkeypatch):
    for key in (
        "ADMIN_TOKEN",
        "ALLOW_LOCAL_TOKEN",
        "FRONTEND_ORIGIN",
        "EDITOR_READ_ONLY",
    ):
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("DATABASE_URL", "postgresql://127.0.0.1/nexus_test")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-client")
    monkeypatch.setenv("SUPER_ADMIN_EMAIL", "owner@example.invalid")
    monkeypatch.setenv("PORT", "8000")
    mock = Mock()
    monkeypatch.setattr(staging.command, "upgrade", mock)
    return mock


@pytest.mark.parametrize(
    "key,value",
    [
        ("DATABASE_URL", ""),
        ("GOOGLE_CLIENT_ID", "  "),
        ("SUPER_ADMIN_EMAIL", ""),
        ("ADMIN_TOKEN", "unexpected"),
        ("ALLOW_LOCAL_TOKEN", "1"),
        ("FRONTEND_ORIGIN", "https://example.invalid"),
        ("EDITOR_READ_ONLY", "typo"),
        ("PORT", "65536"),
    ],
)
def test_invalid_settings_prevent_migrations(upgrade, monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    with pytest.raises(RuntimeError):
        staging.prepare_database()
    upgrade.assert_not_called()


def test_only_writable_staging_runs_migrations(upgrade, monkeypatch):
    monkeypatch.setenv("EDITOR_READ_ONLY", "1")
    staging.prepare_database()
    upgrade.assert_not_called()
    monkeypatch.setenv("EDITOR_READ_ONLY", "0")
    staging.prepare_database()
    upgrade.assert_called_once()
    assert upgrade.call_args.args[1] == "head"
