"""Add promotion_id to users table

Revision ID: 009
Revises: 008
Create Date: 2026-01-14 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '009'
down_revision = '008'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add promotion_id column
    op.add_column('users', sa.Column('promotion_id', sa.Integer(), nullable=True))
    # Add foreign key constraint to promotions
    op.create_foreign_key('fk_users_promotion_id', 'users', 'promotions', ['promotion_id'], ['id'], ondelete='SET NULL')


def downgrade() -> None:
    # Remove foreign key constraint
    op.drop_constraint('fk_users_promotion_id', 'users', type_='foreignkey')
    # Remove promotion_id column
    op.drop_column('users', 'promotion_id')
