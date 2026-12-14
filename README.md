# Nexus Space-Tech Club · MUJ

The club website for Manipal University Jaipur. React renders the public pages and editor. FastAPI serves the content from PostgreSQL.

[Project plan](docs/PLAN.md) · [Milestones](https://github.com/Nexus-Web-Development/nexus-web/milestones) · [Contributing](CONTRIBUTING.md) · [CI runs](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml)

| Directory | Responsibility |
| --- | --- |
| `frontend/src/pages` | Home, About Us, Team, Events, Projects, Contact and the editor |
| `frontend/src/components` | Shared layout, navigation and page rendering |
| `frontend/src/lib/content.js` | Public API client and offline starter copy |
| `backend` | FastAPI routes, Alembic migrations and PostgreSQL tests |
| `.github` | PR checks, dependency updates and contribution templates |

## Frontend quick start

Use Node.js 24 with npm. From the repository root run

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The public pages use starter copy if the API is unavailable. The editor requires the backend. The old `/missions` URL redirects to `/projects`.

## Run the API and database

Install uv and Docker with Compose. In a separate terminal at the repository root run

```sh
docker compose up -d --wait db
cd backend
uv sync --locked
cp -n .env.example .env
uv run alembic upgrade head
uv run uvicorn main:app --reload
```

Alternatively, point `DATABASE_URL` in `backend/.env` at a dedicated local PostgreSQL database before migrating. The Compose database listens on loopback port 5432 and keeps data in a named volume. Stop it with `docker compose down` from the root.

Check [database health](http://127.0.0.1:8000/api/health) and [interactive API docs](http://127.0.0.1:8000/docs). Vite forwards `/api` to port 8000.

## Edit content locally

1. Generate a token with `openssl rand -hex 32`. Set `ADMIN_TOKEN` in `backend/.env` to that value and restart FastAPI. Missing or short tokens disable writes.
2. Open [the editor](http://localhost:5173/admin), select a page and change the title, description or ordered text entries. Add or remove lines to manage entries.
3. Enter the token and choose **Publish changes**. Open the public page to verify it. Clear the token when done. Unsaved changes are lost when switching pages.
4. If another editor published first, copy your changes, reload and reconcile them with the latest revision.

This first version supports plain text. Public reads are open and writes require a bearer token. Keep it out of Git, screenshots and Vite variables. Use this setup for development. Individual accounts, structured records and release checks are tracked in [Backend 2](https://github.com/Nexus-Web-Development/nexus-web/milestone/3).
