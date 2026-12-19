from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from app.models.attempt import Attempt, AttemptStatus
from app.models.question import Choice, Question
from app.models.quiz import Quiz
from app.schemas.quiz import QuizIn, QuizSummaryOut, QuizTeacherDetailOut


def validate_draw_counts(
    questions: list[Question],
    easy_count: int,
    medium_count: int,
    hard_count: int,
) -> None:
    """Vérifie que la banque contient assez de questions pour le tirage demandé."""
    bank = {"EASY": 0, "MEDIUM": 0, "HARD": 0}
    for q in questions:
        bank[q.difficulty] = bank.get(q.difficulty, 0) + 1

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
    configured = quiz.easy_count + quiz.medium_count + quiz.hard_count
    return configured if configured > 0 else len(quiz.questions)


def _participants_map(db: Session, quiz_ids: list[int]) -> dict[int, int]:
    if not quiz_ids:
        return {}
    rows = (
        db.query(Attempt.quiz_id, func.count(Attempt.id))
        .filter(
            Attempt.quiz_id.in_(quiz_ids),
            Attempt.status == AttemptStatus.SUBMITTED.value,
        )
        .group_by(Attempt.quiz_id)
        .all()
    )
    return {qid: count for qid, count in rows}


def _to_summary(quiz: Quiz, participants_count: int) -> QuizSummaryOut:
    return QuizSummaryOut(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description,
        duration_minutes=quiz.duration_minutes,
        points_correct=quiz.points_correct,
        points_wrong=quiz.points_wrong,
        easy_count=quiz.easy_count,
        medium_count=quiz.medium_count,
        hard_count=quiz.hard_count,
        drawn_questions_count=_drawn_count(quiz),
        bank_count=len(quiz.questions),
        is_published=quiz.is_published,
        participants_count=participants_count,
        created_at=quiz.created_at,
    )


def list_teacher_quizzes(db: Session, teacher_id: int) -> list[QuizSummaryOut]:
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


def get_quiz_for_teacher(db: Session, quiz_id: int, teacher_id: int) -> Quiz:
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
    db: Session, quiz_id: int, teacher_id: int
) -> QuizTeacherDetailOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    counts = _participants_map(db, [quiz.id])
    summary = _to_summary(quiz, counts.get(quiz.id, 0))
    return QuizTeacherDetailOut(
        **summary.model_dump(),
        network_grace_seconds=quiz.network_grace_seconds,
        questions=quiz.questions,
    )


def _replace_questions(quiz: Quiz, questions_data: list) -> None:
    quiz.questions.clear()
    for q_data in questions_data:
        clean_explanation = (q_data.explanation or "").strip() or None
        question = Question(
            prompt=q_data.prompt.strip(),
            difficulty=q_data.difficulty.value,
            explanation=clean_explanation,
        )
        for c_data in q_data.choices:
            question.choices.append(
                Choice(label=c_data.label.strip(), is_correct=c_data.is_correct)
            )
        quiz.questions.append(question)


def create_quiz(db: Session, teacher_id: int, data: QuizIn) -> QuizTeacherDetailOut:
    quiz = Quiz(
        teacher_id=teacher_id,
        title=data.title.strip(),
        description=data.description.strip(),
        duration_minutes=data.duration_minutes,
        network_grace_seconds=data.network_grace_seconds,
        points_correct=data.points_correct,
        points_wrong=data.points_wrong,
        easy_count=data.easy_count,
        medium_count=data.medium_count,
        hard_count=data.hard_count,
        is_published=False,
    )
    _replace_questions(quiz, data.questions)
    validate_draw_counts(
        quiz.questions, data.easy_count, data.medium_count, data.hard_count
    )

    db.add(quiz)
    db.commit()
    return get_teacher_quiz_detail(db, quiz.id, teacher_id)


def update_quiz(
    db: Session, quiz_id: int, teacher_id: int, data: QuizIn
) -> QuizTeacherDetailOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    quiz.title = data.title.strip()
    quiz.description = data.description.strip()
    quiz.duration_minutes = data.duration_minutes
    quiz.network_grace_seconds = data.network_grace_seconds
    quiz.points_correct = data.points_correct
    quiz.points_wrong = data.points_wrong
    quiz.easy_count = data.easy_count
    quiz.medium_count = data.medium_count
    quiz.hard_count = data.hard_count

    _replace_questions(quiz, data.questions)
    validate_draw_counts(
        quiz.questions, data.easy_count, data.medium_count, data.hard_count
    )

    db.commit()
    return get_teacher_quiz_detail(db, quiz.id, teacher_id)


def delete_quiz(db: Session, quiz_id: int, teacher_id: int) -> None:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    db.delete(quiz)
    db.commit()


def set_quiz_published(
    db: Session, quiz_id: int, teacher_id: int, publish: bool
) -> QuizSummaryOut:
    quiz = get_quiz_for_teacher(db, quiz_id, teacher_id)
    if publish:
        if len(quiz.questions) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ajoutez au moins une question avant de publier le quiz.",
            )
        validate_draw_counts(
            quiz.questions, quiz.easy_count, quiz.medium_count, quiz.hard_count
        )

    quiz.is_published = publish
    db.commit()
    counts = _participants_map(db, [quiz.id])
    return _to_summary(quiz, counts.get(quiz.id, 0))
