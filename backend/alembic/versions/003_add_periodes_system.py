"""Add periodes system for journal de formation

Revision ID: 003
Revises: 002
Create Date: 2025-12-06

Description:
    - Supprimer expected_hours de journal_templates
    - Supprimer description et hours de journals_formation
    - Créer la table journal_periodes
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision: str = '003'
down_revision: Union[str, None] = '002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Applique les changements à la base de données.

    Steps:
    1. Créer la table journal_periodes
    2. Migrer les données existantes (description et hours) vers des périodes
    3. Supprimer les colonnes description et hours de journals_formation
    4. Supprimer expected_hours de journal_templates
    """
    conn = op.get_bind()

    # Step 1: Créer la table journal_periodes
    op.create_table(
        'journal_periodes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('journal_id', sa.Integer(), nullable=False),
        sa.Column('date_debut', sa.DateTime(), nullable=False),
        sa.Column('date_fin', sa.DateTime(), nullable=False),
        sa.Column('description_missions', sa.String(length=2000), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_journal_periodes_id'), 'journal_periodes', ['id'], unique=False)
    op.create_foreign_key(
        'journal_periodes_journal_id_fkey',
        'journal_periodes', 'journals_formation',
        ['journal_id'], ['id'],
        ondelete='CASCADE'
    )
    op.create_index(op.f('idx_journal_periodes_journal_id'), 'journal_periodes', ['journal_id'], unique=False)

    # Step 2: Migrer les données existantes
    # Pour chaque journal existant, créer une période avec les données actuelles
    conn.execute(text("""
        INSERT INTO journal_periodes (journal_id, date_debut, date_fin, description_missions, created_at, updated_at)
        SELECT
            id,
            date AS date_debut,
            date + INTERVAL '1 day' AS date_fin,
            description AS description_missions,
            created_at,
            updated_at
        FROM journals_formation
        WHERE description IS NOT NULL AND description != ''
    """))

    # Step 3: Supprimer les colonnes de journals_formation
    op.drop_column('journals_formation', 'description')
    op.drop_column('journals_formation', 'hours')

    # Step 4: Supprimer expected_hours de journal_templates
    op.drop_column('journal_templates', 'expected_hours')


def downgrade() -> None:
    """
    Annule les changements (rollback).

    ATTENTION: Cette opération peut entraîner une perte de données.
    """
    conn = op.get_bind()

    # Ré-ajouter expected_hours à journal_templates
    op.add_column('journal_templates', sa.Column('expected_hours', sa.Integer(), nullable=True))
    conn.execute(text("UPDATE journal_templates SET expected_hours = 8"))
    op.alter_column('journal_templates', 'expected_hours', nullable=False)

    # Ré-ajouter description et hours à journals_formation
    op.add_column('journals_formation', sa.Column('description', sa.String(length=2000), nullable=True))
    op.add_column('journals_formation', sa.Column('hours', sa.Integer(), nullable=True))

    # Restaurer les valeurs depuis la première période
    conn.execute(text("""
        UPDATE journals_formation jf
        SET description = jp.description_missions,
            hours = 8
        FROM journal_periodes jp
        WHERE jf.id = jp.journal_id
        AND jp.id = (
            SELECT MIN(id) FROM journal_periodes WHERE journal_id = jf.id
        )
    """))

    # Mettre les valeurs par défaut pour les journaux sans périodes
    conn.execute(text("""
        UPDATE journals_formation
        SET description = 'Migré depuis périodes',
            hours = 8
        WHERE description IS NULL
    """))

    # Rendre les colonnes NOT NULL
    op.alter_column('journals_formation', 'description', nullable=False)
    op.alter_column('journals_formation', 'hours', nullable=False)

    # Supprimer la table journal_periodes
    op.drop_index('idx_journal_periodes_journal_id', table_name='journal_periodes')
    op.drop_index('ix_journal_periodes_id', table_name='journal_periodes')
    op.drop_constraint('journal_periodes_journal_id_fkey', 'journal_periodes', type_='foreignkey')
    op.drop_table('journal_periodes')
