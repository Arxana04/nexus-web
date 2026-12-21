import hashlib
import os
import secrets
from typing import Annotated, Literal

import psycopg
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request
from google.oauth2 import id_token
from psycopg.rows import dict_row
from pydantic import BaseModel, EmailStr, Field

router = APIRouter(prefix="/api/admin")


def database():
    with psycopg.connect(
        os.environ["DATABASE_URL"], row_factory=dict_row, connect_timeout=5
    ) as conn:
        yield conn


# Commit writes before clients can act on a successful response.
DB = Annotated[psycopg.Connection, Depends(database, scope="function")]
Bearer = Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())]


def owner():
    return os.getenv("SUPER_ADMIN_EMAIL", "").strip().lower()


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def log(db, email, action, target):
    db.execute(
        "INSERT INTO activity(actor,action,target) VALUES(%s,%s,%s)",
        (email, action, target),
    )


def profile(row):
    if row["email"] == owner():
        row["role"] = "super_admin"
    return row


def current(db: DB, auth: Bearer):
    if not os.getenv("GOOGLE_CLIENT_ID"):
        if os.getenv("RENDER") or len(os.getenv("ADMIN_TOKEN", "")) < 32:
            raise HTTPException(503, "Google sign-in required")
        if secrets.compare_digest(
            auth.credentials.encode(), os.environ["ADMIN_TOKEN"].encode()
        ):
            return {"email": "local", "role": "admin", "sections": []}
        raise HTTPException(401)
    row = db.execute(
        """SELECT m.email,role,sections FROM members m JOIN sessions s USING(email)
    WHERE s.digest=%s AND expires>now() FOR SHARE OF m""",
        (digest(auth.credentials),),
    ).fetchone()
    if not row:
        raise HTTPException(401, "Session expired")
    return profile(row)


User = Annotated[dict, Depends(current)]


def require_owner(user: User):
    if user["role"] != "super_admin":
        raise HTTPException(403)
    return user


Owner = Annotated[dict, Depends(require_owner)]


@router.get("/config")
def config():
    return {
        "client_id": os.getenv("GOOGLE_CLIENT_ID"),
        "local": not bool(os.getenv("RENDER")),
    }


class Login(BaseModel):
    credential: str = Field(max_length=8192)


@router.post("/login")
def login(body: Login, db: DB):
    audience = os.getenv("GOOGLE_CLIENT_ID")
    if not audience or not owner():
        raise HTTPException(503)
    try:
        claims = id_token.verify_oauth2_token(
            body.credential, Request(), audience=audience
        )
    except (ValueError, GoogleAuthError):
        raise HTTPException(401, "Invalid Google credential") from None
    email = claims.get("email", "").lower()
    sub = claims.get("sub")
    if (
        not sub
        or claims.get("email_verified") is not True
        or not (email.endswith("@gmail.com") or claims.get("hd"))
    ):
        raise HTTPException(403, "Use verified Gmail or Google Workspace")
    if email == owner():
        db.execute(
            "INSERT INTO members(email,role) VALUES(%s,'viewer') ON CONFLICT DO NOTHING",
            (email,),
        )
    row = db.execute(
        """UPDATE members SET subject=%s WHERE email=%s AND (subject IS NULL OR subject=%s)
        RETURNING email,role,sections""",
        (sub, email, sub),
    ).fetchone()
    if not row:
        raise HTTPException(403, "Access not granted")
    token = secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE expires<=now()")
    db.execute(
        "INSERT INTO sessions(digest,email) VALUES(%s,%s)", (digest(token), email)
    )
    log(db, email, "Signed in", "Google")
    return {**profile(row), "token": token}


@router.post("/logout")
def logout(user: User, db: DB, auth: Bearer):
    db.execute("DELETE FROM sessions WHERE digest=%s", (digest(auth.credentials),))
    log(db, user["email"], "Signed out", "Session")
    return {"ok": True}


@router.get("/members")
def members(user: Owner, db: DB):
    return [
        profile(r)
        for r in db.execute("SELECT email,role,sections FROM members ORDER BY email")
    ]


class Grant(BaseModel):
    email: EmailStr
    role: Literal["admin", "editor", "viewer", "remove"]
    sections: list[
        Literal["home", "about", "events", "team", "projects", "contact"]
    ] = Field(default_factory=list, max_length=6)


@router.put("/members")
def grant(body: Grant, user: Owner, db: DB):
    email = body.email.lower()
    if email == owner():
        raise HTTPException(403, "Owner is protected")
    sections = body.sections if body.role == "editor" else []
    if body.role == "editor" and not sections:
        raise HTTPException(422, "Select sections")
    if body.role == "remove":
        db.execute("DELETE FROM members WHERE email=%s", (email,))
        action = "Removed access"
    else:
        db.execute(
            """INSERT INTO members(email,role,sections) VALUES(%s,%s,%s)
        ON CONFLICT(email) DO UPDATE SET role=excluded.role,sections=excluded.sections""",
            (email, body.role, sections),
        )
        action = f"Assigned {body.role} " + ", ".join(sections)
    db.execute("DELETE FROM sessions WHERE email=%s", (email,))
    log(db, user["email"], action.strip(), email)
    return {"ok": True}


@router.get("/activity")
def activity(user: Owner, db: DB):
    return db.execute("SELECT * FROM activity ORDER BY id DESC LIMIT 100").fetchall()
