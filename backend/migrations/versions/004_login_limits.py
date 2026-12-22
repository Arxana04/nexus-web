"""Share login budgets across API processes."""

from alembic import op

revision = "004"
down_revision = "003"


def upgrade():
    op.execute("""CREATE TABLE login_limits (
        client text PRIMARY KEY,
        attempts bigint NOT NULL DEFAULT 1,
        resets timestamptz NOT NULL DEFAULT now() + interval '1 minute'
    )""")
    op.execute("CREATE INDEX login_limits_resets ON login_limits(resets)")


def downgrade():
    op.execute("DROP TABLE login_limits")
