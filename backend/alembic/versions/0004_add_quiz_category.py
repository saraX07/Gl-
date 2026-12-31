"""add category column to quizzes

Revision ID: 0004_add_quiz_category
Revises: 0003_add_question_explanation
Create Date: 2026-12-20
"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0004_add_quiz_category"
down_revision: Union[str, None] = "0003_add_question_explanation"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "quizzes",
        sa.Column(
            "category",
            sa.String(length=100),
            nullable=True,
            server_default="Génie logiciel",
        ),
    )


def downgrade() -> None:
    op.drop_column("quizzes", "category")
