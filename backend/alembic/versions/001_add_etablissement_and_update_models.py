"""Add etablissement and update promotion and journal models

Revision ID: 001
Revises:
Create Date: 2025-12-05

Description:
    - Créer la table etablissements
    - Ajouter etablissement_id à la table promotions
    - Ajouter promotion_id et deadline à la table journals_formation
    - Créer les index nécessaires
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision: str = '001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Applique les changements à la base de données.

    Steps:
    1. Créer la table etablissements
    2. Insérer un établissement par défaut (ESEO)
    3. Ajouter etablissement_id à promotions (avec valeur par défaut)
    4. Créer une promotion par défaut si nécessaire
    5. Ajouter promotion_id et deadline à journals_formation
    """
    conn = op.get_bind()

    # Step 1: Créer la table etablissements
    op.create_table(
        'etablissements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('address', sa.String(length=500), nullable=True),
        sa.Column('city', sa.String(length=100), nullable=True),
        sa.Column('postal_code', sa.String(length=10), nullable=True),
        sa.Column('phone', sa.String(length=20), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_etablissements_id'), 'etablissements', ['id'], unique=False)

    # Step 2: Insérer un établissement par défaut
    conn.execute(text("""
        INSERT INTO etablissements (name, city, created_at, updated_at)
        VALUES ('ESEO', 'Angers', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    """))

    # Step 3: Ajouter etablissement_id à promotions
    op.add_column('promotions', sa.Column('etablissement_id', sa.Integer(), nullable=True))

    # Mettre à jour les promotions existantes avec l'établissement par défaut
    conn.execute(text("""
        UPDATE promotions
        SET etablissement_id = (SELECT id FROM etablissements LIMIT 1)
        WHERE etablissement_id IS NULL
    """))

    # Rendre la colonne NOT NULL
    op.alter_column('promotions', 'etablissement_id', nullable=False)
    op.create_foreign_key(
        'promotions_etablissement_id_fkey',
        'promotions', 'etablissements',
        ['etablissement_id'], ['id'],
        ondelete='CASCADE'
    )
    op.create_index(op.f('idx_promotions_etablissement_id'), 'promotions', ['etablissement_id'], unique=False)

    # Step 4: Créer une promotion par défaut si aucune n'existe
    result = conn.execute(text("SELECT COUNT(*) FROM promotions")).scalar()
    if result == 0:
        conn.execute(text("""
            INSERT INTO promotions (name, year, description, etablissement_id, created_at, updated_at)
            VALUES (
                'Promotion 2025',
                2025,
                'Promotion par défaut',
                (SELECT id FROM etablissements LIMIT 1),
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            )
        """))

    # Step 5: Ajouter promotion_id à journals_formation
    op.add_column('journals_formation', sa.Column('promotion_id', sa.Integer(), nullable=True))

    # Mettre à jour les journaux existants avec la première promotion
    conn.execute(text("""
        UPDATE journals_formation
        SET promotion_id = (SELECT id FROM promotions LIMIT 1)
        WHERE promotion_id IS NULL
    """))

    # Rendre la colonne NOT NULL
    op.alter_column('journals_formation', 'promotion_id', nullable=False)
    op.create_foreign_key(
        'journals_formation_promotion_id_fkey',
        'journals_formation', 'promotions',
        ['promotion_id'], ['id'],
        ondelete='CASCADE'
    )
    op.create_index(op.f('idx_journals_promotion_id'), 'journals_formation', ['promotion_id'], unique=False)

    # Step 6: Ajouter deadline à journals_formation
    op.add_column('journals_formation', sa.Column('deadline', sa.DateTime(), nullable=True))

    # Mettre à jour les journaux existants: deadline = date du journal + 7 jours
    conn.execute(text("""
        UPDATE journals_formation
        SET deadline = date + INTERVAL '7 days'
        WHERE deadline IS NULL
    """))

    # Rendre la colonne NOT NULL
    op.alter_column('journals_formation', 'deadline', nullable=False)
    op.create_index(op.f('idx_journals_deadline'), 'journals_formation', ['deadline'], unique=False)


def downgrade() -> None:
    """
    Annule les changements (rollback).

    ATTENTION: Cette opération peut entraîner une perte de données.
    """
    # Supprimer les index
    op.drop_index(op.f('idx_journals_deadline'), table_name='journals_formation')
    op.drop_index(op.f('idx_journals_promotion_id'), table_name='journals_formation')
    op.drop_index(op.f('idx_promotions_etablissement_id'), table_name='promotions')
    op.drop_index(op.f('ix_etablissements_id'), table_name='etablissements')

    # Supprimer les foreign keys
    op.drop_constraint('journals_formation_promotion_id_fkey', 'journals_formation', type_='foreignkey')
    op.drop_constraint('promotions_etablissement_id_fkey', 'promotions', type_='foreignkey')

    # Supprimer les colonnes
    op.drop_column('journals_formation', 'deadline')
    op.drop_column('journals_formation', 'promotion_id')
    op.drop_column('promotions', 'etablissement_id')

    # Supprimer la table etablissements
    op.drop_table('etablissements')
