"""initial_schema

Revision ID: 10c3316b53a2
Revises: 
Create Date: 2026-10-29 13:33:15.012770

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '10c3316b53a2'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create the complete initial schema from the application's declarative models.
    # Import models first so all tables are registered with Base.metadata.
    from app.core.database import Base
    from app.models import models  # noqa: F401
    Base.metadata.create_all(bind=op.get_bind())


def downgrade() -> None:
    """Downgrade schema."""
    from app.core.database import Base
    from app.models import models  # noqa: F401
    Base.metadata.drop_all(bind=op.get_bind())
