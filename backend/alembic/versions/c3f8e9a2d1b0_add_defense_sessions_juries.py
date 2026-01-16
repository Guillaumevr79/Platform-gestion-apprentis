"""Add defense sessions, juries and evaluations tables

Revision ID: c3f8e9a2d1b0
Revises: b79d7d9c8bb1
Create Date: 2026-01-16 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c3f8e9a2d1b0'
down_revision = 'b79d7d9c8bb1'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create defense_sessions table FIRST
    op.create_table(
        'defense_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=500), nullable=False),
        sa.Column('description', sa.String(length=2000), nullable=True),
        sa.Column('promotion_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.DateTime(), nullable=False),
        sa.Column('end_date', sa.DateTime(), nullable=False),
        sa.Column('location', sa.String(length=500), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=True),
        sa.Column('created_by', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['promotion_id'], ['promotions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_defense_sessions_id'), 'defense_sessions', ['id'], unique=False)
    
    # Create juries table SECOND
    op.create_table(
        'juries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=500), nullable=True),
        sa.Column('description', sa.String(length=2000), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['session_id'], ['defense_sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_juries_id'), 'juries', ['id'], unique=False)
    
    # Create jury_members association table THIRD (after juries exist)
    op.create_table(
        'jury_members',
        sa.Column('jury_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(length=50), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['jury_id'], ['juries.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('jury_id', 'user_id')
    )
    
    # Create defenses table
    op.create_table(
        'defenses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('apprenti_id', sa.Integer(), nullable=False),
        sa.Column('jury_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(length=500), nullable=False),
        sa.Column('description', sa.String(length=2000), nullable=True),
        sa.Column('start_time', sa.DateTime(), nullable=False),
        sa.Column('end_time', sa.DateTime(), nullable=False),
        sa.Column('location', sa.String(length=500), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=True),
        sa.Column('grade', sa.String(length=10), nullable=True),
        sa.Column('feedback', sa.String(length=5000), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['apprenti_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['jury_id'], ['juries.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['session_id'], ['defense_sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_defenses_id'), 'defenses', ['id'], unique=False)
    
    # Create defense_evaluations table
    op.create_table(
        'defense_evaluations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('defense_id', sa.Integer(), nullable=False),
        sa.Column('evaluator_id', sa.Integer(), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=False),
        sa.Column('technical_score', sa.Integer(), nullable=True),
        sa.Column('presentation_score', sa.Integer(), nullable=True),
        sa.Column('comments', sa.String(length=5000), nullable=True),
        sa.Column('evaluation_date', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['defense_id'], ['defenses.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['evaluator_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_defense_evaluations_id'), 'defense_evaluations', ['id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_defense_evaluations_id'), table_name='defense_evaluations')
    op.drop_table('defense_evaluations')
    op.drop_index(op.f('ix_defenses_id'), table_name='defenses')
    op.drop_table('defenses')
    op.drop_table('jury_members')
    op.drop_index(op.f('ix_juries_id'), table_name='juries')
    op.drop_table('juries')
    op.drop_index(op.f('ix_defense_sessions_id'), table_name='defense_sessions')
    op.drop_table('defense_sessions')
