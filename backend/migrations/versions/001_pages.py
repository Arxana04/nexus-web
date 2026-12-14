"""Seed the public pages with the original React starter copy."""

from alembic import op

revision = "001"
down_revision = None


def upgrade():
    op.execute("""
        CREATE TABLE pages (
            slug text PRIMARY KEY,
            title text NOT NULL,
            description text NOT NULL,
            items text[] NOT NULL DEFAULT '{}',
            version integer NOT NULL DEFAULT 1
        )
    """)
    op.execute("""
        INSERT INTO pages (slug, title, description, items) VALUES
        ('home', 'Explore beyond the ordinary',
         'Welcome to Nexus, the space-tech community at Manipal University Jaipur.',
         ARRAY['Discover our club', 'Explore projects', 'Meet the team']),
        ('about', 'About Nexus', 'Learn about our club, community, and work in space technology.', '{}'),
        ('projects', 'Projects', 'Explore the projects and missions our members are working on.', '{}'),
        ('events', 'Events', 'Find workshops, talks, and upcoming club events.', '{}'),
        ('team', 'Team', 'Meet the people building and supporting the Nexus community.', '{}'),
        ('contact', 'Contact', 'Get in touch with the Nexus Space-Tech Club.', '{}')
    """)


def downgrade():
    op.execute("DROP TABLE pages")
