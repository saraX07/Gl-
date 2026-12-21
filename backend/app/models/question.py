import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import relationship

from app.database import Base


class DifficultyLevel(str, Enum):
    EASY = "EASY"
    MEDIUM = "MEDIUM"
    HARD = "HARD"


class Question(Base):
    """Modèle aligné sur la table Supabase public.questions (clés UUID)."""

    __tablename__ = "questions"

    id = Column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    quiz_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("quizzes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_text = Column(Text, nullable=False)
    difficulty = Column(String(20), nullable=False, default="MEDIUM")
    points = Column(Numeric(5, 2), nullable=True, default=2)
    explanation = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )

    quiz = relationship("Quiz", back_populates="questions")
    choices = relationship(
        "Choice", back_populates="question", cascade="all, delete-orphan"
    )


class Choice(Base):
    """Modèle aligné sur la table Supabase public.choices (clés UUID)."""

    __tablename__ = "choices"

    id = Column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    question_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("questions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    choice_text = Column(Text, nullable=False)
    is_correct = Column(Boolean, nullable=True, default=False)

    question = relationship("Question", back_populates="choices")
