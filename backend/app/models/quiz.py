import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import relationship

from app.database import Base


class Quiz(Base):
    """Modèle aligné sur la table Supabase public.quizzes (clés primaires UUID)."""

    __tablename__ = "quizzes"

    id = Column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    teacher_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True, default="")
    category = Column(String(100), nullable=True, default="Génie logiciel")
    duration = Column(Integer, nullable=False, default=15)
    questions_count = Column(Integer, nullable=True)
    easy_count = Column(Integer, nullable=True, default=0)
    medium_count = Column(Integer, nullable=True, default=0)
    hard_count = Column(Integer, nullable=True, default=0)
    points_correct = Column(Numeric(5, 2), nullable=True, default=2)
    points_wrong = Column(Numeric(5, 2), nullable=True, default=-0.5)
    is_published = Column(Boolean, nullable=True, default=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )

    teacher = relationship("User")
    questions = relationship(
        "Question", back_populates="quiz", cascade="all, delete-orphan"
    )
    attempts = relationship("Attempt", back_populates="quiz")
