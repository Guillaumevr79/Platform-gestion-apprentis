"""add_logo_url_to_etablissements

Revision ID: 005
Revises: 004
Create Date: 2026-01-11

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '005'
down_revision = '004'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Ajouter la colonne logo_url à la table etablissements
    op.add_column('etablissements', sa.Column('logo_url', sa.String(500), nullable=True))


def downgrade() -> None:
    # Supprimer la colonne logo_url de la table etablissements
    op.drop_column('etablissements', 'logo_url')
