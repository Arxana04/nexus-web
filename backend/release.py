"""Serve the production Vite bundle alongside the API."""

import os
from pathlib import Path

from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from main import app
from staging import validate_settings

if os.getenv("RENDER"):
    validate_settings()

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
