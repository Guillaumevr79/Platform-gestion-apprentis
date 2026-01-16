"""add_deliverable_templates

Revision ID: b79d7d9c8bb1
Revises: 009
Create Date: 2026-01-15 20:55:00.980149

Description:
    - Créer la table deliverable_templates
    - Ajouter template_id à la table deliverables
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b79d7d9c8bb1'
down_revision: Union[str, None] = '009'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Applique les changements à la base de données.
    
    Steps:
    1. Créer la table deliverable_templates
    2. Ajouter template_id à deliverables
    3. Modifier le status par défaut de deliverables (submitted → draft)
    """
    
    # Step 1: Créer la table deliverable_templates
    op.create_table(
        'deliverable_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('promotion_id', sa.Integer(), nullable=False),
        sa.Column('etablissement_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.String(length=2000), nullable=False),
        sa.Column('school_level', sa.String(length=10), nullable=False),
        sa.Column('deadline', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['promotion_id'], ['promotions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['etablissement_id'], ['etablissements.id'], ondelete='CASCADE')
    )
    op.create_index(op.f('ix_deliverable_templates_id'), 'deliverable_templates', ['id'], unique=False)
    
    # Step 2: Ajouter template_id à deliverables (nullable car les livrables existants n'ont pas de template)
    op.add_column('deliverables', sa.Column('template_id', sa.Integer(), nullable=True))
    op.create_foreign_key(
        'fk_deliverables_template_id',
        'deliverables', 'deliverable_templates',
        ['template_id'], ['id'],
        ondelete='CASCADE'
    )
    
    # Step 3: Modifier le status par défaut de deliverables
    # Mettre à jour les livrables existants avec status 'submitted' vers 'draft'
    conn = op.get_bind()
    conn.execute(sa.text("""
        UPDATE deliverables
        SET status = 'draft'
        WHERE status = 'submitted'
    """))


def downgrade() -> None:
    """
    Annule les changements.
    """
    # Supprimer la FK template_id de deliverables
    op.drop_constraint('fk_deliverables_template_id', 'deliverables', type_='foreignkey')
    op.drop_column('deliverables', 'template_id')
    
    # Supprimer la table deliverable_templates
    op.drop_index(op.f('ix_deliverable_templates_id'), table_name='deliverable_templates')
    op.drop_table('deliverable_templates')

