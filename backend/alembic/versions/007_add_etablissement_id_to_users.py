"""Add etablissement_id to users table

Revision ID: 007
Revises: 006
Create Date: 2024-01-xx xx:xx:xx.xxxxxx

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '007'
down_revision = '006'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add etablissement_id column
    op.add_column('users', sa.Column('etablissement_id', sa.Integer(), nullable=True))
    # Add foreign key constraint
    op.create_foreign_key('fk_users_etablissement_id', 'users', 'etablissements', ['etablissement_id'], ['id'], ondelete='SET NULL')


def downgrade() -> None:
    # Remove foreign key constraint
    op.drop_constraint('fk_users_etablissement_id', 'users', type_='foreignkey')
    # Remove etablissement_id column
    op.drop_column('users', 'etablissement_id')
