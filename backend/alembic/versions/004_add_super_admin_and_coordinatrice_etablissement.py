"""add super_admin role and coordinatrice_etablissement table

Revision ID: 004
Revises: 003
Create Date: 2026-01-09

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '004'
down_revision = '003'
branch_labels = None
depends_on = None


def upgrade():
    # Ajouter le champ archived aux établissements
    op.add_column('etablissements', sa.Column('archived', sa.Boolean(), nullable=False, server_default='false'))
    
    # Créer la table d'association coordinatrice <-> établissement
    op.create_table(
        'coordinatrice_etablissement',
        sa.Column('coordinatrice_id', sa.Integer(), nullable=False),
        sa.Column('etablissement_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['coordinatrice_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['etablissement_id'], ['etablissements.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('coordinatrice_id', 'etablissement_id')
    )
    
    # Ajouter le nouveau rôle super_admin à l'enum UserRole
    # Note: PostgreSQL nécessite une modification spéciale pour les ENUM
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'super_admin'")


def downgrade():
    # Supprimer le champ archived
    op.drop_column('etablissements', 'archived')
    
    # Supprimer la table d'association
    op.drop_table('coordinatrice_etablissement')
    
    # Note: On ne peut pas facilement supprimer une valeur d'un ENUM en PostgreSQL
    # Il faudrait recréer tout l'enum, ce qui est complexe et risqué
    # On laisse donc la valeur 'super_admin' même en cas de downgrade
