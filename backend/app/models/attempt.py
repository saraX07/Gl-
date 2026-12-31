import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import relationship

from app.database import Base


class AttemptStatus(str, Enum):
    IN_PROGRESS = "in_progress"
    SUBMITTED = "completed"
    EXPIRED = "expired"


class Attempt(Base):
    """Modèle aligné sur la table Supabase public.attempts (clés UUID)."""

    __tablename__ = "attempts"
    __table_args__ = (
        CheckConstraint(
            "status IN ('in_progress', 'completed', 'expired')",
            name="attempts_status_check",
        ),
    )

    id = Column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    student_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    quiz_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("quizzes.id"),
        nullable=False,
        index=True,
    )
    started_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )
    submitted_at = Column(DateTime(timezone=True), nullable=True)
    score = Column(Numeric(8, 2), nullable=True, default=0)
    status = Column(String(20), nullable=True, default=AttemptStatus.IN_PROGRESS.value)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )

    quiz = relationship("Quiz", back_populates="attempts")
    student = relationship("User")
    attempt_questions = relationship(
        "AttemptQuestion",
        back_populates="attempt",
        cascade="all, delete-orphan",
        order_by="AttemptQuestion.question_order",
    )


class AttemptQuestion(Base):
    """Modèle aligné sur public.attempt_questions (questions tirées par tentative)."""

    __tablename__ = "attempt_questions"
    __table_args__ = (
        UniqueConstraint(
            "attempt_id",
            "question_id",
            name="attempt_questions_attempt_id_question_id_key",
        ),
        UniqueConstraint(
            "attempt_id",
            "question_order",
            name="attempt_questions_attempt_id_question_order_key",
        ),
    )

    id = Column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    attempt_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("attempts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("questions.id"),
        nullable=False,
        index=True,
    )
    question_order = Column(Integer, nullable=False)

    attempt = relationship("Attempt", back_populates="attempt_questions")
    question = relationship("Question")
    answer = relationship(
        "AttemptAnswer",
        back_populates="attempt_question",
        uselist=False,
        cascade="all, delete-orphan",
    )


class AttemptAnswer(Base):
    """Modèle aligné sur public.attempt_answers (référencé via attempt_question_id)."""

    __tablename__ = "attempt_answers"

    id = Column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    attempt_question_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("attempt_questions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    choice_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("choices.id"),
        nullable=True,
        index=True,
    )
    is_correct = Column(Boolean, nullable=True)
    points_earned = Column(Numeric(5, 2), nullable=True, default=0)
    answered_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )

    attempt_question = relationship("AttemptQuestion", back_populates="answer")
    choice = relationship("Choice")
