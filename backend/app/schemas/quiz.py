from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.question import DifficultyLevel


class ChoiceIn(BaseModel):
    label: str = Field(..., min_length=1, max_length=500)
    is_correct: bool = False


class ChoiceTeacherOut(BaseModel):
    id: UUID
    label: str
    is_correct: bool


class ChoiceStudentOut(BaseModel):
    """Proposition envoyée à l'étudiant : ne contient jamais is_correct."""

    id: UUID
    label: str


class QuestionIn(BaseModel):
    id: UUID | None = None
    prompt: str = Field(..., min_length=3, max_length=2000)
    difficulty: DifficultyLevel = DifficultyLevel.MEDIUM
    points: float | None = Field(default=None, gt=0, le=100)
    explanation: str | None = Field(default=None, max_length=2000)
    choices: list[ChoiceIn] = Field(..., min_length=2, max_length=6)

    @model_validator(mode="after")
    def validate_single_correct_choice(self):
        correct_count = sum(1 for c in self.choices if c.is_correct)
        if correct_count != 1:
            raise ValueError(
                "Chaque question doit avoir exactement une bonne réponse."
            )
        return self


class QuestionTeacherOut(BaseModel):
    id: UUID
    prompt: str
    difficulty: DifficultyLevel
    points: float = 2.0
    explanation: str | None = None
    choices: list[ChoiceTeacherOut]


class QuestionStudentOut(BaseModel):
    """Question envoyée à l'étudiant pendant le passage du quiz."""

    id: UUID
    prompt: str
    difficulty: DifficultyLevel
    choices: list[ChoiceStudentOut]


class QuizIn(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    description: str = Field(default="", max_length=2000)
    category: str | None = Field(default="Génie logiciel", max_length=100)
    duration_minutes: int = Field(default=15, ge=1, le=240)
    network_grace_seconds: int = Field(default=15, ge=0, le=120)
    points_correct: float = Field(default=2.0, gt=0, le=100)
    points_wrong: float = Field(default=-0.5, ge=-100, le=100)
    total_points: float | None = Field(default=None, gt=0, le=1000)
    easy_count: int = Field(default=0, ge=0, le=200)
    medium_count: int = Field(default=0, ge=0, le=200)
    hard_count: int = Field(default=0, ge=0, le=200)
    questions: list[QuestionIn] = Field(default_factory=list)


class QuizSummaryOut(BaseModel):
    id: UUID
    title: str
    description: str
    category: str = "Génie logiciel"
    duration_minutes: int
    points_correct: float
    points_wrong: float
    total_points: float = 0.0
    easy_count: int
    medium_count: int
    hard_count: int
    drawn_questions_count: int
    bank_count: int
    is_published: bool
    participants_count: int
    created_at: datetime | None = None


class QuizTeacherDetailOut(QuizSummaryOut):
    network_grace_seconds: int
    questions: list[QuestionTeacherOut]


class ImportRowError(BaseModel):
    row_number: int
    reason: str
    raw_preview: str = ""


class ImportReportOut(BaseModel):
    total_rows: int
    imported_count: int
    rejected_count: int
    errors: list[ImportRowError]
