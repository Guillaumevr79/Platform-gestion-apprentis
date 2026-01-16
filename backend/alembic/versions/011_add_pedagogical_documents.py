"""add pedagogical documents

Revision ID: 011
Revises: ('010', 'c3f8e9a2d1b0')
Create Date: 2026-01-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "011"
down_revision: Union[str, Sequence[str], None] = ("010", "c3f8e9a2d1b0")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "pedagogical_documents",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.String(length=2000), nullable=True),
        sa.Column("file_url", sa.String(length=1000), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("file_type", sa.String(length=50), nullable=True),
        sa.Column("publish_comment", sa.String(length=2000), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("published_at", sa.DateTime(), nullable=True),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_pedagogical_documents_id"), "pedagogical_documents", ["id"], unique=False)
    op.create_index(op.f("ix_pedagogical_documents_is_published"), "pedagogical_documents", ["is_published"], unique=False)
    op.create_index(op.f("ix_pedagogical_documents_published_at"), "pedagogical_documents", ["published_at"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_pedagogical_documents_published_at"), table_name="pedagogical_documents")
    op.drop_index(op.f("ix_pedagogical_documents_is_published"), table_name="pedagogical_documents")
    op.drop_index(op.f("ix_pedagogical_documents_id"), table_name="pedagogical_documents")
    op.drop_table("pedagogical_documents")
