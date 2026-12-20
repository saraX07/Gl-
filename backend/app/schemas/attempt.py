from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.attempt import AttemptStatus
from app.schemas.quiz import QuestionStudentOut


class SavedAnswerOut(BaseModel):
    question_id: UUID
    selected_choice_id: UUID | None = None


class StartAttemptOut(BaseModel):
    attempt_id: UUID
    quiz_id: UUID
    quiz_title: str
    duration_minutes: int
    started_at: datetime
    expires_at: datetime
    remaining_seconds: int
    saved_answers: list[SavedAnswerOut] = Field(default_factory=list)
    questions: list[QuestionStudentOut]


class ActiveAttemptOut(BaseModel):
    """Tentative récupérée pour passage/reprise (sans aucune bonne réponse)."""

    attempt_id: UUID
    quiz_id: UUID
    quiz_title: str
    status: AttemptStatus
    duration_minutes: int
    started_at: datetime
    expires_at: datetime
    remaining_seconds: int
    saved_answers: list[SavedAnswerOut] = Field(default_factory=list)
    questions: list[QuestionStudentOut] = Field(default_factory=list)


class SaveAnswerIn(BaseModel):
    question_id: UUID
    selected_choice_id: UUID | None = None


class SaveAnswerOut(BaseModel):
    attempt_id: UUID
    question_id: UUID
    selected_choice_id: UUID | None = None
    saved: bool = True


class AnswerSubmission(BaseModel):
    question_id: UUID
    selected_choice_id: UUID | None = None


class SubmitAttemptIn(BaseModel):
    answers: list[AnswerSubmission] = Field(default_factory=list)


class DifficultyBreakdownOut(BaseModel):
    difficulty: str
    correct: int
    total: int


class QuestionCorrectionOut(BaseModel):
    """Correction détaillée d'une question, renvoyée uniquement après soumission."""

    question_id: UUID
    prompt: str
    difficulty: str
    selected_choice_id: UUID | None = None
    selected_choice_label: str | None = None
    correct_choice_id: UUID | None = None
    correct_choice_label: str | None = None
    is_correct: bool
    points_awarded: float
    explanation: str | None = None


class AttemptResultOut(BaseModel):
    attempt_id: UUID
    quiz_id: UUID
    quiz_title: str
    status: AttemptStatus
    results_available: bool = False
    score: float
    max_score: float
    success_percentage: float = 0.0
    correct_count: int
    wrong_count: int
    blank_count: int
    total_questions: int
    points_correct: float
    points_wrong: float
    points_unanswered: float = 0.0
    duration_minutes: int
    elapsed_seconds: int
    rank: int | None = None
    total_participants: int = 0
    submitted_at: datetime | None = None
    difficulty_breakdown: list[DifficultyBreakdownOut] = Field(default_factory=list)
    corrections: list[QuestionCorrectionOut] = Field(default_factory=list)


class StudentAttemptSummaryOut(BaseModel):
    attempt_id: UUID
    quiz_id: UUID
    quiz_title: str
    status: AttemptStatus
    score: float
    max_score: float
    percentage: float = 0.0
    rank: int | None = None
    total_participants: int = 0
    submitted_at: datetime | None = None


class LeaderboardEntryOut(BaseModel):
    rank: int
    student_id: UUID
    student_name: str
    score: float
    max_score: float
    percentage: float = 0.0
    elapsed_seconds: int
    submitted_at: datetime


class QuizLeaderboardOut(BaseModel):
    quiz_id: UUID
    quiz_title: str
    total_participants: int
    average_score: float
    entries: list[LeaderboardEntryOut]
