from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.models.attempt import Attempt, AttemptStatus
from app.models.quiz import Quiz
from app.models.user import User
from app.schemas.student import (
    StudentDashboardOut,
    StudentQuizDetailOut,
    StudentQuizOut,
)
from app.services.attempt_service import _ensure_utc, list_student_attempts

DEFAULT_QUIZ_INSTRUCTIONS = [
    "Le chronomètre démarre dès que vous cliquez sur « Démarrer le quiz » et ne peut pas être mis en pause.",
    "Le temps restant est calculé à partir de l'échéance fixée par le serveur.",
    "Vos réponses sont enregistrées automatiquement au fur et à mesure de votre progression.",
    "En cas de rafraîchissement de la page, votre tentative et vos réponses enregistrées sont restaurées.",
    "À la fin du temps imparti, la tentative est soumise automatiquement.",
    "Les bonnes réponses ne sont affichées qu'après confirmation de la soumission par le serveur.",
]


def _drawn_count(quiz: Quiz) -> int:
    configured = quiz.easy_count + quiz.medium_count + quiz.hard_count
    return configured if configured > 0 else len(quiz.questions)


def _quiz_status_for_student(
    quiz: Quiz,
    student_attempts: list[Attempt],
    now: datetime,
) -> tuple[str, int | None, int | None]:
    active_attempt_id: int | None = None
    last_attempt_id: int | None = None

    quiz_attempts = [a for a in student_attempts if a.quiz_id == quiz.id]
    quiz_attempts.sort(key=lambda a: _ensure_utc(a.started_at), reverse=True)

    for attempt in quiz_attempts:
        if attempt.status == AttemptStatus.IN_PROGRESS.value:
            deadline = _ensure_utc(attempt.expires_at) + timedelta(
                seconds=quiz.network_grace_seconds
            )
            if now <= deadline:
                active_attempt_id = attempt.id
                break
        elif attempt.status == AttemptStatus.SUBMITTED.value and last_attempt_id is None:
            last_attempt_id = attempt.id

    if active_attempt_id is not None:
        return "IN_PROGRESS", active_attempt_id, last_attempt_id
    if last_attempt_id is not None:
        return "COMPLETED", None, last_attempt_id
    return "AVAILABLE", None, None


def _participants_count_by_quiz(db: Session, quiz_ids: list[int]) -> dict[int, int]:
    if not quiz_ids:
        return {}
    submitted = (
        db.query(Attempt.quiz_id, Attempt.student_id)
        .filter(
            Attempt.quiz_id.in_(quiz_ids),
            Attempt.status == AttemptStatus.SUBMITTED.value,
        )
        .all()
    )
    grouped: dict[int, set[int]] = {}
    for quiz_id, student_id in submitted:
        grouped.setdefault(quiz_id, set()).add(student_id)
    return {qid: len(students) for qid, students in grouped.items()}


def _build_student_quiz_out(
    quiz: Quiz,
    student_attempts: list[Attempt],
    participants_map: dict[int, int],
    now: datetime,
) -> StudentQuizOut:
    availability_status, active_attempt_id, last_attempt_id = _quiz_status_for_student(
        quiz, student_attempts, now
    )
    return StudentQuizOut(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description,
        teacher_name=quiz.teacher.full_name if quiz.teacher else "",
        duration_minutes=quiz.duration_minutes,
        drawn_questions_count=_drawn_count(quiz),
        bank_count=len(quiz.questions),
        points_correct=quiz.points_correct,
        points_wrong=quiz.points_wrong,
        points_unanswered=0.0,
        easy_count=quiz.easy_count,
        medium_count=quiz.medium_count,
        hard_count=quiz.hard_count,
        is_published=quiz.is_published,
        availability_status=availability_status,
        participants_count=participants_map.get(quiz.id, 0),
        active_attempt_id=active_attempt_id,
        last_attempt_id=last_attempt_id,
        created_at=quiz.created_at,
    )


def list_student_quizzes(db: Session, student_id: int) -> list[StudentQuizOut]:
    """Liste les quiz publiés enrichis avec l'enseignant et le statut pour l'étudiant."""
    quizzes = (
        db.query(Quiz)
        .options(selectinload(Quiz.teacher), selectinload(Quiz.questions))
        .filter(Quiz.is_published.is_(True))
        .order_by(Quiz.created_at.desc())
        .all()
    )
    student_attempts = (
        db.query(Attempt).filter(Attempt.student_id == student_id).all()
    )
    participants_map = _participants_count_by_quiz(db, [q.id for q in quizzes])
    now = datetime.now(timezone.utc)

    return [
        _build_student_quiz_out(quiz, student_attempts, participants_map, now)
        for quiz in quizzes
    ]


def get_student_quiz_detail(
    db: Session, quiz_id: int, student_id: int
) -> StudentQuizDetailOut:
    """Renvoie les informations et consignes d'un quiz publié (sans aucune question ni corrigé)."""
    quiz = (
        db.query(Quiz)
        .options(selectinload(Quiz.teacher), selectinload(Quiz.questions))
        .filter(Quiz.id == quiz_id)
        .first()
    )
    if quiz is None or not quiz.is_published:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz introuvable ou non publié.",
        )

    student_attempts = (
        db.query(Attempt)
        .filter(Attempt.student_id == student_id, Attempt.quiz_id == quiz_id)
        .all()
    )
    participants_map = _participants_count_by_quiz(db, [quiz_id])
    now = datetime.now(timezone.utc)
    base = _build_student_quiz_out(quiz, student_attempts, participants_map, now)

    return StudentQuizDetailOut(
        **base.model_dump(),
        instructions=DEFAULT_QUIZ_INSTRUCTIONS,
    )


def get_student_dashboard(db: Session, current_user: User) -> StudentDashboardOut:
    """Agrège les statistiques, tentatives récentes et quiz disponibles de l'étudiant."""
    all_quizzes = list_student_quizzes(db, current_user.id)
    recent_attempts = list_student_attempts(db, current_user.id)

    actionable_quizzes = [
        q for q in all_quizzes if q.availability_status in ("AVAILABLE", "IN_PROGRESS")
    ]
    average_score = (
        round(sum(a.percentage for a in recent_attempts) / len(recent_attempts), 1)
        if recent_attempts
        else None
    )

    return StudentDashboardOut(
        student_name=current_user.full_name,
        total_available_quizzes=len(actionable_quizzes),
        completed_quizzes=len(recent_attempts),
        average_score=average_score,
        recent_attempts=recent_attempts[:5],
        available_quizzes=actionable_quizzes or all_quizzes[:4],
    )
