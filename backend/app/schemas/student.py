from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.attempt import StudentAttemptSummaryOut


class StudentQuizOut(BaseModel):
    """Résumé d'un quiz publié vu par un étudiant (sans aucune bonne réponse)."""

    id: UUID
    title: str
    description: str
    teacher_name: str
    duration_minutes: int
    drawn_questions_count: int
    bank_count: int
    points_correct: float
    points_wrong: float
    points_unanswered: float = 0.0
    is_published: bool
    availability_status: str
    participants_count: int
    active_attempt_id: UUID | None = None
    last_attempt_id: UUID | None = None
    created_at: datetime | None = None


class StudentQuizDetailOut(StudentQuizOut):
    """Détail d'un quiz destiné à la page d'instructions étudiante."""

    instructions: list[str] = Field(default_factory=list)


class StudentDashboardOut(BaseModel):
    """Données agrégées du tableau de bord étudiant."""

    student_name: str
    total_available_quizzes: int
    completed_quizzes: int
    in_progress_attempts: int = 0
    average_score: float | None = None
    recent_attempts: list[StudentAttemptSummaryOut] = Field(default_factory=list)
    available_quizzes: list[StudentQuizOut] = Field(default_factory=list)
