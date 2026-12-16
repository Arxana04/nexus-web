"""Google identities, revocable sessions and activity."""

from alembic import op

revision = "003"
down_revision = "002"


def upgrade():
    op.execute("""CREATE TABLE members (
    email text PRIMARY KEY, subject text UNIQUE, role text NOT NULL CHECK(role IN ('admin','editor','viewer')),
    sections text[] NOT NULL DEFAULT '{}')""")
    op.execute("""CREATE TABLE sessions (
    digest text PRIMARY KEY, email text REFERENCES members ON DELETE CASCADE NOT NULL,
    expires timestamptz NOT NULL DEFAULT now()+interval '1 hour')""")
    op.execute("""CREATE TABLE activity (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(),
    actor text NOT NULL, action text NOT NULL, target text NOT NULL)""")


def downgrade():
    op.execute("DROP TABLE sessions, members, activity")
