"""Add etablissement_id to journal_templates

Revision ID: 008
Revises: 007
Create Date: 2026-01-12 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '008'
down_revision = '007'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Ajouter la colonne etablissement_id (nullable d'abord)
    op.add_column('journal_templates', sa.Column('etablissement_id', sa.Integer(), nullable=True))
    
    # Créer la foreign key
    op.create_foreign_key(
        'fk_journal_templates_etablissement_id',
        'journal_templates',
        'etablissements',
        ['etablissement_id'],
        ['id'],
        ondelete='CASCADE'
    )
    
    # Récupérer le nombre total de promotions et journaux existants
    conn = op.get_bind()
    
    # Lier les journaux existants aux établissements via les promotions
    # UPDATE journal_templates SET etablissement_id = promotions.etablissement_id WHERE journal_templates.promotion_id = promotions.id
    conn.execute(
        sa.text("""
            UPDATE journal_templates
            SET etablissement_id = promotions.etablissement_id
            FROM promotions
            WHERE journal_templates.promotion_id = promotions.id
        """)
    )
    
    # Rendre la colonne non-nullable
    op.alter_column('journal_templates', 'etablissement_id', existing_type=sa.Integer(), nullable=False)


def downgrade() -> None:
    # Supprimer la foreign key et la colonne
    op.drop_constraint('fk_journal_templates_etablissement_id', 'journal_templates', type_='foreignkey')
    op.drop_column('journal_templates', 'etablissement_id')
