"""Add school_level to journal_templates table

Revision ID: 006
Revises: 005
Create Date: 2024-01-xx xx:xx:xx.xxxxxx

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '006'
down_revision = '005'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add school_level column with default value 'Ea1'
    op.add_column('journal_templates', sa.Column('school_level', sa.String(10), nullable=False, server_default='Ea1'))


def downgrade() -> None:
    # Remove school_level column
    op.drop_column('journal_templates', 'school_level')
