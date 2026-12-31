"""add easy_count, medium_count, hard_count columns to quizzes

Revision ID: 0005_add_quiz_draw_counts
Revises: 0004_add_quiz_category
Create Date: 2026-12-21
"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0005_add_quiz_draw_counts"
down_revision: Union[str, None] = "0004_add_quiz_category"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "quizzes",
        sa.Column("easy_count", sa.Integer(), nullable=True, server_default="0"),
    )
    op.add_column(
        "quizzes",
        sa.Column("medium_count", sa.Integer(), nullable=True, server_default="0"),
    )
    op.add_column(
        "quizzes",
        sa.Column("hard_count", sa.Integer(), nullable=True, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("quizzes", "hard_count")
    op.drop_column("quizzes", "medium_count")
    op.drop_column("quizzes", "easy_count")
