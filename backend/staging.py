"""Check the staging environment before allowing Alembic to change the database."""

import os

from alembic import command
from alembic.config import Config
from dotenv import load_dotenv

from access import read_only


def validate_settings():
    for key in ("DATABASE_URL", "GOOGLE_CLIENT_ID", "SUPER_ADMIN_EMAIL"):
        if not os.getenv(key, "").strip():
            raise RuntimeError(f"Missing staging setting: {key}")
    if (
        os.getenv("ADMIN_TOKEN")
        or os.getenv("ALLOW_LOCAL_TOKEN") == "1"
        or os.getenv("FRONTEND_ORIGIN")
    ):
        raise RuntimeError(
            "Remove development credentials and cross-origin settings from staging"
        )
    if os.getenv("EDITOR_READ_ONLY", "0") not in ("0", "1"):
        raise RuntimeError("EDITOR_READ_ONLY must be 0 or 1")


def prepare_database():
    validate_settings()
    port = os.getenv("PORT", "")
    if not port.isdecimal() or not 1 <= int(port) <= 65535:
        raise RuntimeError("Provide a valid staging PORT")
    if not read_only():
        command.upgrade(Config("alembic.ini"), "head")


if __name__ == "__main__":
    load_dotenv()
    prepare_database()
