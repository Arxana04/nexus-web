"""Serve the production Vite bundle alongside the API."""

import os
from pathlib import Path

from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from main import app

if os.getenv("RENDER"):
    if not all(
        os.getenv(key, "").strip()
        for key in ("DATABASE_URL", "GOOGLE_CLIENT_ID", "SUPER_ADMIN_EMAIL")
    ):
        raise RuntimeError(
            "Configure the managed database and Google sign-in before staging"
        )
    if (
        os.getenv("ADMIN_TOKEN")
        or os.getenv("ALLOW_LOCAL_TOKEN") == "1"
        or os.getenv("FRONTEND_ORIGIN")
    ):
        raise RuntimeError(
            "Remove development credentials and cross-origin settings from staging"
        )

dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")


@app.get("/favicon.svg", include_in_schema=False)
def favicon():
    return FileResponse(dist / "favicon.svg")


def index():
    return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})


# Keep unknown API endpoints and missing assets as real 404s.
for route in (
    "/",
    "/about",
    "/events",
    "/projects",
    "/missions",
    "/team",
    "/contact",
    "/admin",
):
    app.add_api_route(route, index, methods=["GET"], include_in_schema=False)
