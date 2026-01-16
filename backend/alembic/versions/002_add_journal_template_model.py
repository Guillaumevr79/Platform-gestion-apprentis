"""Add JournalTemplate model and update JournalDeFormation

Revision ID: 002
Revises: 001
Create Date: 2025-12-05

Description:
    - Créer la table journal_templates pour les templates de journaux
    - Ajouter template_id à la table journals_formation
    - Supprimer promotion_id et deadline de journals_formation (maintenant dans template)
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision: str = '002'
down_revision: Union[str, None] = '001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Applique les changements à la base de données.

    Steps:
    1. Créer la table journal_templates
    2. Migrer les données existantes de journals_formation vers journal_templates
    3. Ajouter template_id à journals_formation
    4. Supprimer promotion_id et deadline de journals_formation
    """
    conn = op.get_bind()

    # Step 1: Créer la table journal_templates
    op.create_table(
        'journal_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('promotion_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.String(length=2000), nullable=False),
        sa.Column('deadline', sa.DateTime(), nullable=False),
        sa.Column('expected_hours', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_journal_templates_id'), 'journal_templates', ['id'], unique=False)
    op.create_foreign_key(
        'journal_templates_promotion_id_fkey',
        'journal_templates', 'promotions',
        ['promotion_id'], ['id'],
        ondelete='CASCADE'
    )
    op.create_index(op.f('idx_journal_templates_promotion_id'), 'journal_templates', ['promotion_id'], unique=False)

    # Step 2: Migrer les données existantes
    # Pour chaque combinaison unique (promotion_id, deadline), créer un template
    conn.execute(text("""
        INSERT INTO journal_templates (promotion_id, title, description, deadline, expected_hours, created_at, updated_at)
        SELECT DISTINCT
            promotion_id,
            'Journal de formation' AS title,
            'Template créé automatiquement lors de la migration' AS description,
            deadline,
            8 AS expected_hours,
            MIN(created_at) AS created_at,
            CURRENT_TIMESTAMP AS updated_at
        FROM journals_formation
        GROUP BY promotion_id, deadline
    """))

    # Step 3: Ajouter template_id à journals_formation
    op.add_column('journals_formation', sa.Column('template_id', sa.Integer(), nullable=True))

    # Lier chaque journal existant à son template correspondant
    conn.execute(text("""
        UPDATE journals_formation jf
        SET template_id = (
            SELECT jt.id
            FROM journal_templates jt
            WHERE jt.promotion_id = jf.promotion_id
            AND jt.deadline = jf.deadline
            LIMIT 1
        )
    """))

    # Rendre la colonne NOT NULL
    op.alter_column('journals_formation', 'template_id', nullable=False)
    op.create_foreign_key(
        'journals_formation_template_id_fkey',
        'journals_formation', 'journal_templates',
        ['template_id'], ['id'],
        ondelete='CASCADE'
    )
    op.create_index(op.f('idx_journals_template_id'), 'journals_formation', ['template_id'], unique=False)

    # Step 4: Supprimer promotion_id et deadline de journals_formation
    op.drop_index('idx_journals_deadline', table_name='journals_formation')
    op.drop_index('idx_journals_promotion_id', table_name='journals_formation')
    op.drop_constraint('journals_formation_promotion_id_fkey', 'journals_formation', type_='foreignkey')
    op.drop_column('journals_formation', 'deadline')
    op.drop_column('journals_formation', 'promotion_id')


def downgrade() -> None:
    """
    Annule les changements (rollback).

    ATTENTION: Cette opération peut entraîner une perte de données.
    """
    conn = op.get_bind()

    # Ré-ajouter promotion_id et deadline à journals_formation
    op.add_column('journals_formation', sa.Column('promotion_id', sa.Integer(), nullable=True))
    op.add_column('journals_formation', sa.Column('deadline', sa.DateTime(), nullable=True))

    # Restaurer les valeurs depuis les templates
    conn.execute(text("""
        UPDATE journals_formation jf
        SET promotion_id = jt.promotion_id,
            deadline = jt.deadline
        FROM journal_templates jt
        WHERE jf.template_id = jt.id
    """))

    # Rendre les colonnes NOT NULL
    op.alter_column('journals_formation', 'promotion_id', nullable=False)
    op.alter_column('journals_formation', 'deadline', nullable=False)

    # Recréer les contraintes
    op.create_foreign_key(
        'journals_formation_promotion_id_fkey',
        'journals_formation', 'promotions',
        ['promotion_id'], ['id'],
        ondelete='CASCADE'
    )
    op.create_index(op.f('idx_journals_promotion_id'), 'journals_formation', ['promotion_id'], unique=False)
    op.create_index(op.f('idx_journals_deadline'), 'journals_formation', ['deadline'], unique=False)

    # Supprimer template_id
    op.drop_index('idx_journals_template_id', table_name='journals_formation')
    op.drop_constraint('journals_formation_template_id_fkey', 'journals_formation', type_='foreignkey')
    op.drop_column('journals_formation', 'template_id')

    # Supprimer la table journal_templates
    op.drop_index('idx_journal_templates_promotion_id', table_name='journal_templates')
    op.drop_index('ix_journal_templates_id', table_name='journal_templates')
    op.drop_constraint('journal_templates_promotion_id_fkey', 'journal_templates', type_='foreignkey')
    op.drop_table('journal_templates')
