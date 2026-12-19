from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.question import DifficultyLevel


class ChoiceIn(BaseModel):
    label: str = Field(..., min_length=1, max_length=500)
    is_correct: bool = False


class ChoiceTeacherOut(BaseModel):
    id: int
    label: str
    is_correct: bool

    model_config = ConfigDict(from_attributes=True)


class ChoiceStudentOut(BaseModel):
    """Proposition envoyée à l'étudiant : ne contient jamais is_correct."""

    id: int
    label: str

    model_config = ConfigDict(from_attributes=True)


class QuestionIn(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=2000)
    difficulty: DifficultyLevel = DifficultyLevel.MEDIUM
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
    id: int
    prompt: str
    difficulty: DifficultyLevel
    explanation: str | None = None
    choices: list[ChoiceTeacherOut]

    model_config = ConfigDict(from_attributes=True)


class QuestionStudentOut(BaseModel):
    """Question envoyée à l'étudiant pendant le passage du quiz."""

    id: int
    prompt: str
    difficulty: DifficultyLevel
    choices: list[ChoiceStudentOut]

    model_config = ConfigDict(from_attributes=True)


class QuizIn(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=2000)
    duration_minutes: int = Field(default=15, ge=1, le=240)
    network_grace_seconds: int = Field(default=15, ge=0, le=120)
    points_correct: float = Field(default=2.0, gt=0, le=100)
    points_wrong: float = Field(default=0.5, ge=0, le=100)
    easy_count: int = Field(default=0, ge=0, le=200)
    medium_count: int = Field(default=0, ge=0, le=200)
    hard_count: int = Field(default=0, ge=0, le=200)
    questions: list[QuestionIn] = Field(default_factory=list)


class QuizSummaryOut(BaseModel):
    id: int
    title: str
    description: str
    duration_minutes: int
    points_correct: float
    points_wrong: float
    easy_count: int
    medium_count: int
    hard_count: int
    drawn_questions_count: int
    bank_count: int
    is_published: bool
    participants_count: int
    created_at: datetime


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
