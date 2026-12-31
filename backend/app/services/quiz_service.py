from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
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
DEFAULT_CATEGORY = "Génie logiciel"


def _normalize_category(raw: str | None) -> str:
    cleaned = (raw or "").strip()
    return cleaned if cleaned else DEFAULT_CATEGORY


def _compute_total_points(quiz: Quiz) -> float:
    if quiz.questions:
        total = sum(
            float(q.points if q.points is not None else (quiz.points_correct or 2.0))
            for q in quiz.questions
        )
        return round(total, 2)
    return round(_drawn_count(quiz) * float(quiz.points_correct or 0.0), 2)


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
        return (
            min(quiz.questions_count, len(quiz.questions))
            if quiz.questions
            else quiz.questions_count
        )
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
        category=_normalize_category(quiz.category),
        duration_minutes=quiz.duration,
        points_correct=float(quiz.points_correct or 0.0),
        points_wrong=float(quiz.points_wrong or 0.0),
        total_points=_compute_total_points(quiz),
        easy_count=int(quiz.easy_count or 0),
        medium_count=int(quiz.medium_count or 0),
        hard_count=int(quiz.hard_count or 0),
        drawn_questions_count=_drawn_count(quiz),
        bank_count=len(quiz.questions),
        is_published=bool(quiz.is_published),
        participants_count=participants_count,
        created_at=quiz.created_at,
    )


def _to_teacher_question(
    question: Question, default_points: float = 2.0
) -> QuestionTeacherOut:
    return QuestionTeacherOut(
        id=question.id,
        prompt=question.question_text,
        difficulty=_normalize_difficulty(question.difficulty),
        points=float(
            question.points if question.points is not None else default_points
        ),
        explanation=question.explanation,
        choices=[
            ChoiceTeacherOut(
                id=c.id,
                label=c.choice_text,
                is_correct=bool(c.is_correct),
            )
            for c in question.choices
        ],
    )


def list_teacher_quizzes(
    db: Session,
    teacher_id: UUID,
    category: str | None = None,
) -> list[QuizSummaryOut]:
    query = (
        db.query(Quiz)
        .options(selectinload(Quiz.questions))
        .filter(Quiz.teacher_id == teacher_id)
    )
    if category and category.strip() and category.strip().upper() != "ALL":
        query = query.filter(func.lower(Quiz.category) == category.strip().lower())
    quizzes = query.order_by(Quiz.created_at.desc()).all()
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
    default_points = float(quiz.points_correct or 2.0)
    return QuizTeacherDetailOut(
        **summary.model_dump(),
        network_grace_seconds=DEFAULT_NETWORK_GRACE_SECONDS,
        questions=[_to_teacher_question(q, default_points) for q in quiz.questions],
    )


def _replace_questions(quiz: Quiz, questions_data: list, points_correct: float) -> None:
    existing_by_id = {q.id: q for q in quiz.questions}
    kept_ids: set[UUID] = set()

    for q_data in questions_data:
        q_points = (
            float(q_data.points) if q_data.points is not None else float(points_correct)
        )
        q_explanation = (q_data.explanation or "").strip() or None
        if q_data.id and q_data.id in existing_by_id:
            question = existing_by_id[q_data.id]
            kept_ids.add(question.id)
            question.question_text = q_data.prompt.strip()
            question.difficulty = q_data.difficulty.value.lower()
            question.points = q_points
            question.explanation = q_explanation

            # Mise à jour des choix en place pour préserver les FK si des tentatives existent
            old_choices = list(question.choices)
            new_choices_data = q_data.choices
            for idx, c_data in enumerate(new_choices_data):
                if idx < len(old_choices):
                    old_choices[idx].choice_text = c_data.label.strip()
                    old_choices[idx].is_correct = c_data.is_correct
                else:
                    question.choices.append(
                        Choice(
                            choice_text=c_data.label.strip(),
                            is_correct=c_data.is_correct,
                        )
                    )
            if len(old_choices) > len(new_choices_data):
                for extra_choice in old_choices[len(new_choices_data) :]:
                    question.choices.remove(extra_choice)
        else:
            question = Question(
                question_text=q_data.prompt.strip(),
                difficulty=q_data.difficulty.value.lower(),
                points=q_points,
                explanation=q_explanation,
            )
            for c_data in q_data.choices:
                question.choices.append(
                    Choice(
                        choice_text=c_data.label.strip(), is_correct=c_data.is_correct
                    )
                )
            quiz.questions.append(question)

    for existing_q in list(quiz.questions):
        if (
            existing_q.id is not None
            and existing_q.id in existing_by_id
            and existing_q.id not in kept_ids
        ):
            quiz.questions.remove(existing_q)


def create_quiz(db: Session, teacher_id: UUID, data: QuizIn) -> QuizTeacherDetailOut:
    total_draw = data.easy_count + data.medium_count + data.hard_count
    quiz = Quiz(
        teacher_id=teacher_id,
        title=data.title.strip(),
        description=data.description.strip(),
        category=_normalize_category(data.category),
        duration=data.duration_minutes,
        questions_count=total_draw if total_draw > 0 else len(data.questions),
        easy_count=int(data.easy_count or 0),
        medium_count=int(data.medium_count or 0),
        hard_count=int(data.hard_count or 0),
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
    quiz.category = _normalize_category(data.category)
    quiz.duration = data.duration_minutes
    quiz.questions_count = total_draw if total_draw > 0 else len(data.questions)
    quiz.easy_count = int(data.easy_count or 0)
    quiz.medium_count = int(data.medium_count or 0)
    quiz.hard_count = int(data.hard_count or 0)
    quiz.points_correct = data.points_correct
    quiz.points_wrong = _normalize_wrong_penalty(data.points_wrong)

    _replace_questions(quiz, data.questions, data.points_correct)
    validate_draw_counts(
        quiz.questions, data.easy_count, data.medium_count, data.hard_count
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Impossible de supprimer une question ou un choix déjà utilisé dans une tentative étudiante.",
        )
    return get_teacher_quiz_detail(db, quiz.id, teacher_id)


def delete_quiz(db: Session, quiz_id: UUID, teacher_id: UUID) -> None:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    db.delete(quiz)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Impossible de supprimer ce quiz car des tentatives étudiantes y sont déjà associées.",
        )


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
