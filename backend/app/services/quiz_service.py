from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from app.models.attempt import Attempt, AttemptStatus
from app.models.question import Choice, DifficultyLevel, Question
from app.models.quiz import Quiz
from app.schemas.quiz import (
    ChoiceTeacherOut,
    QuestionTeacherOut,
    QuizIn,
    QuizSummaryOut,
    QuizTeacherDetailOut,
)

DEFAULT_NETWORK_GRACE_SECONDS = 15


def _normalize_difficulty(raw: str | None) -> DifficultyLevel:
    val = (raw or "MEDIUM").strip().upper()
    if val in DifficultyLevel.__members__:
        return DifficultyLevel[val]
    return DifficultyLevel.MEDIUM


def _normalize_wrong_penalty(raw_value: float | None) -> float:
    """Stocke la pénalité selon la convention Supabase : valeur négative (ex. -0.5)."""
    if raw_value is None or raw_value == 0:
        return 0.0
    return -abs(float(raw_value))


def validate_draw_counts(
    questions: list[Question],
    easy_count: int,
    medium_count: int,
    hard_count: int,
) -> None:
    """Vérifie que la banque contient assez de questions pour le tirage demandé."""
    bank = {"EASY": 0, "MEDIUM": 0, "HARD": 0}
    for q in questions:
        key = (q.difficulty or "MEDIUM").strip().upper()
        bank[key] = bank.get(key, 0) + 1

    if easy_count > bank["EASY"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Pas assez de questions faciles ({bank['EASY']} disponibles, {easy_count} demandées).",
        )
    if medium_count > bank["MEDIUM"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Pas assez de questions moyennes ({bank['MEDIUM']} disponibles, {medium_count} demandées).",
        )
    if hard_count > bank["HARD"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Pas assez de questions difficiles ({bank['HARD']} disponibles, {hard_count} demandées).",
        )


def _drawn_count(quiz: Quiz) -> int:
    if quiz.questions_count and quiz.questions_count > 0:
        return min(quiz.questions_count, len(quiz.questions)) if quiz.questions else quiz.questions_count
    return len(quiz.questions)


def _participants_map(db: Session, quiz_ids: list[UUID]) -> dict[UUID, int]:
    if not quiz_ids:
        return {}
    rows = (
        db.query(Attempt.quiz_id, func.count(Attempt.id))
        .filter(
            Attempt.quiz_id.in_(quiz_ids),
            func.lower(Attempt.status) == AttemptStatus.SUBMITTED.value,
        )
        .group_by(Attempt.quiz_id)
        .all()
    )
    return {qid: count for qid, count in rows}


def _to_summary(quiz: Quiz, participants_count: int) -> QuizSummaryOut:
    return QuizSummaryOut(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description or "",
        duration_minutes=quiz.duration,
        points_correct=float(quiz.points_correct or 0.0),
        points_wrong=float(quiz.points_wrong or 0.0),
        easy_count=0,
        medium_count=0,
        hard_count=0,
        drawn_questions_count=_drawn_count(quiz),
        bank_count=len(quiz.questions),
        is_published=bool(quiz.is_published),
        participants_count=participants_count,
        created_at=quiz.created_at,
    )


def _to_teacher_question(question: Question) -> QuestionTeacherOut:
    return QuestionTeacherOut(
        id=question.id,
        prompt=question.question_text,
        difficulty=_normalize_difficulty(question.difficulty),
        explanation=None,
        choices=[
            ChoiceTeacherOut(
                id=c.id,
                label=c.choice_text,
                is_correct=bool(c.is_correct),
            )
            for c in question.choices
        ],
    )


def list_teacher_quizzes(db: Session, teacher_id: UUID) -> list[QuizSummaryOut]:
    quizzes = (
        db.query(Quiz)
        .options(selectinload(Quiz.questions))
        .filter(Quiz.teacher_id == teacher_id)
        .order_by(Quiz.created_at.desc())
        .all()
    )
    counts = _participants_map(db, [q.id for q in quizzes])
    return [_to_summary(q, counts.get(q.id, 0)) for q in quizzes]


def list_published_quizzes(db: Session) -> list[QuizSummaryOut]:
    quizzes = (
        db.query(Quiz)
        .options(selectinload(Quiz.questions))
        .filter(Quiz.is_published.is_(True))
        .order_by(Quiz.created_at.desc())
        .all()
    )
    counts = _participants_map(db, [q.id for q in quizzes])
    return [_to_summary(q, counts.get(q.id, 0)) for q in quizzes]


def get_quiz_for_teacher(db: Session, quiz_id: UUID, teacher_id: UUID) -> Quiz:
    quiz = (
        db.query(Quiz)
        .options(selectinload(Quiz.questions).selectinload(Question.choices))
        .filter(Quiz.id == quiz_id)
        .first()
    )
    if quiz is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Quiz introuvable."
        )
    if quiz.teacher_id != teacher_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous n'êtes pas autorisé à modifier ce quiz.",
        )
    return quiz


def get_teacher_quiz_detail(
    db: Session, quiz_id: UUID, teacher_id: UUID
) -> QuizTeacherDetailOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    counts = _participants_map(db, [quiz.id])
    summary = _to_summary(quiz, counts.get(quiz.id, 0))
    return QuizTeacherDetailOut(
        **summary.model_dump(),
        network_grace_seconds=DEFAULT_NETWORK_GRACE_SECONDS,
        questions=[_to_teacher_question(q) for q in quiz.questions],
    )


def _replace_questions(quiz: Quiz, questions_data: list, points_correct: float) -> None:
    quiz.questions.clear()
    for q_data in questions_data:
        question = Question(
            question_text=q_data.prompt.strip(),
            difficulty=q_data.difficulty.value,
            points=points_correct,
        )
        for c_data in q_data.choices:
            question.choices.append(
                Choice(choice_text=c_data.label.strip(), is_correct=c_data.is_correct)
            )
        quiz.questions.append(question)


def create_quiz(db: Session, teacher_id: UUID, data: QuizIn) -> QuizTeacherDetailOut:
    total_draw = data.easy_count + data.medium_count + data.hard_count
    quiz = Quiz(
        teacher_id=teacher_id,
        title=data.title.strip(),
        description=data.description.strip(),
        duration=data.duration_minutes,
        questions_count=total_draw if total_draw > 0 else len(data.questions),
        points_correct=data.points_correct,
        points_wrong=_normalize_wrong_penalty(data.points_wrong),
        is_published=False,
    )
    _replace_questions(quiz, data.questions, data.points_correct)
    validate_draw_counts(
        quiz.questions, data.easy_count, data.medium_count, data.hard_count
    )

    db.add(quiz)
    db.commit()
    return get_teacher_quiz_detail(db, quiz.id, teacher_id)


def update_quiz(
    db: Session, quiz_id: UUID, teacher_id: UUID, data: QuizIn
) -> QuizTeacherDetailOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    total_draw = data.easy_count + data.medium_count + data.hard_count
    quiz.title = data.title.strip()
    quiz.description = data.description.strip()
    quiz.duration = data.duration_minutes
    quiz.questions_count = total_draw if total_draw > 0 else len(data.questions)
    quiz.points_correct = data.points_correct
    quiz.points_wrong = _normalize_wrong_penalty(data.points_wrong)

    _replace_questions(quiz, data.questions, data.points_correct)
    validate_draw_counts(
        quiz.questions, data.easy_count, data.medium_count, data.hard_count
    )

    db.commit()
    return get_teacher_quiz_detail(db, quiz.id, teacher_id)


def delete_quiz(db: Session, quiz_id: UUID, teacher_id: UUID) -> None:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    db.delete(quiz)
    db.commit()


def set_quiz_published(
    db: Session, quiz_id: UUID, teacher_id: UUID, publish: bool
) -> QuizSummaryOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    if publish and len(quiz.questions) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ajoutez au moins une question avant de publier le quiz.",
        )

    quiz.is_published = publish
    db.commit()
    counts = _participants_map(db, [quiz.id])
    return _to_summary(quiz, counts.get(quiz.id, 0))
