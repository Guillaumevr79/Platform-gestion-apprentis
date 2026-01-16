"""add_meeting_link_to_calendar

Revision ID: 010
Revises: b79d7d9c8bb1
Create Date: 2026-01-16

Description:
    - Ajouter la colonne meeting_link à la table school_calendar
    - Permet de stocker un lien Teams/Zoom pour les réunions
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '010'
down_revision: Union[str, None] = 'b79d7d9c8bb1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Ajoute la colonne meeting_link à school_calendar.
    """
    op.add_column('school_calendar',
        sa.Column('meeting_link', sa.String(500), nullable=True))


def downgrade() -> None:
    """
    Supprime la colonne meeting_link de school_calendar.
    """
    op.drop_column('school_calendar', 'meeting_link')
