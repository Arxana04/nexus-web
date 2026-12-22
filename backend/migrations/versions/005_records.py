"""Typed details for events, projects and team entries.

Existing names and captions stay in `items` untouched. Downgrading drops the
details, which also makes archived entries public again.
"""

from alembic import op

revision = "005"
down_revision = "004"


def upgrade():
    op.execute("""ALTER TABLE pages ADD COLUMN details jsonb NOT NULL DEFAULT '[]'
        CHECK (jsonb_typeof(details) = 'array')""")


def downgrade():
    op.execute("ALTER TABLE pages DROP COLUMN details")
