import random
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from app.models.attempt import (
    Attempt,
    AttemptAnswer,
    AttemptQuestion,
    AttemptStatus,
)
from app.models.question import DifficultyLevel, Question
from app.models.quiz import Quiz
from app.models.user import User, UserRole
from app.schemas.attempt import (
    ActiveAttemptOut,
    AttemptResultOut,
    DifficultyBreakdownOut,
    LeaderboardEntryOut,
    QuestionCorrectionOut,
    QuizLeaderboardOut,
    SaveAnswerIn,
    SaveAnswerOut,
    SavedAnswerOut,
    StartAttemptOut,
    StudentAttemptSummaryOut,
    SubmitAttemptIn,
)
from app.schemas.quiz import ChoiceStudentOut, QuestionStudentOut
from app.services.quiz_service import DEFAULT_NETWORK_GRACE_SECONDS


def _ensure_utc(dt: datetime | None) -> datetime:
    if dt is None:
        return datetime.now(timezone.utc)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _normalize_difficulty_str(raw: str | None) -> str:
    val = (raw or "MEDIUM").strip().upper()
    if val in DifficultyLevel.__members__:
        return val
    return DifficultyLevel.MEDIUM.value


def _normalize_status(raw: str | None) -> AttemptStatus:
    val = (raw or AttemptStatus.IN_PROGRESS.value).strip().lower()
    if val in (AttemptStatus.SUBMITTED.value, "submitted"):
        return AttemptStatus.SUBMITTED
    if val == AttemptStatus.EXPIRED.value:
        return AttemptStatus.EXPIRED
    return AttemptStatus.IN_PROGRESS


def _compute_expires_at(attempt: Attempt, quiz: Quiz) -> datetime:
    return _ensure_utc(attempt.started_at) + timedelta(minutes=int(quiz.duration or 15))


def _compute_percentage(score: float, max_score: float) -> float:
    if max_score <= 0:
        return 0.0
    return round((max(0.0, score) / max_score) * 100, 1)


def _wrong_deduction(points_wrong: float | None) -> float:
    """Retourne la déduction positive à soustraire pour une mauvaise réponse.

    Convention confirmée : points_wrong = -0.5 signifie une déduction de 0.5 pt
    (on ne soustrait jamais un nombre négatif).
    """
    return abs(float(points_wrong or 0.0))


def _to_student_question(question: Question) -> QuestionStudentOut:
    """Sérialise une question pour l'étudiant sans jamais exposer is_correct."""
    diff_str = _normalize_difficulty_str(question.difficulty)
    return QuestionStudentOut(
        id=question.id,
        prompt=question.question_text,
        difficulty=DifficultyLevel[diff_str],
        choices=[
            ChoiceStudentOut(id=c.id, label=c.choice_text) for c in question.choices
        ],
    )


def select_random_questions_by_difficulty(
    questions: list[Question],
    easy_count: int,
    medium_count: int,
    hard_count: int,
) -> list[Question]:
    """Tire aléatoirement un sous-ensemble de questions par niveau de difficulté."""
    if easy_count + medium_count + hard_count == 0:
        selected = list(questions)
        random.shuffle(selected)
        return selected

    by_diff: dict[str, list[Question]] = {"EASY": [], "MEDIUM": [], "HARD": []}
    for q in questions:
        key = _normalize_difficulty_str(q.difficulty)
        by_diff.setdefault(key, []).append(q)

    targets = {"EASY": easy_count, "MEDIUM": medium_count, "HARD": hard_count}
    selected: list[Question] = []
    for diff, count in targets.items():
        pool = by_diff.get(diff, [])
        if count > len(pool):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Banque insuffisante pour le niveau {diff}.",
            )
        if count > 0:
            selected.extend(random.sample(pool, count))

    random.shuffle(selected)
    return selected


def select_quiz_questions(quiz: Quiz) -> list[Question]:
    """Sélectionne les questions selon easy/medium/hard_count ou questions_count."""
    easy = int(quiz.easy_count or 0)
    medium = int(quiz.medium_count or 0)
    hard = int(quiz.hard_count or 0)
    if easy + medium + hard > 0:
        return select_random_questions_by_difficulty(
            list(quiz.questions), easy, medium, hard
        )

    pool = list(quiz.questions)
    random.shuffle(pool)
    target = quiz.questions_count
    if target and 0 < target < len(pool):
        return pool[:target]
    return pool


def is_submission_on_time(
    started_at: datetime,
    submitted_at: datetime,
    duration_minutes: int,
    network_grace_seconds: int = DEFAULT_NETWORK_GRACE_SECONDS,
) -> bool:
    """Vérifie côté serveur que la soumission respecte durée + marge réseau."""
    deadline = _ensure_utc(started_at) + timedelta(
        minutes=duration_minutes, seconds=network_grace_seconds
    )
    return _ensure_utc(submitted_at) <= deadline


def calculate_weighted_score(
    correct_count: int,
    wrong_count: int,
    points_correct: float,
    points_wrong: float,
) -> float:
    """Calcule le score pondéré : +points_correct, -abs(points_wrong), 0 sans réponse."""
    deduction = _wrong_deduction(points_wrong)
    raw = (correct_count * float(points_correct)) - (wrong_count * deduction)
    return round(raw, 2)


def _question_points(question: Question, quiz: Quiz) -> float:
    """Points d'une question, aligné sur la formule Enseignant (fallback quiz.points_correct)."""
    if question.points is not None:
        return float(question.points)
    return float(quiz.points_correct if quiz.points_correct is not None else 2.0)


def _compute_max_score(attempt: Attempt, quiz: Quiz) -> float:
    return round(
        sum(_question_points(aq.question, quiz) for aq in attempt.attempt_questions),
        2,
    )


def _saved_answers_list(attempt: Attempt) -> list[SavedAnswerOut]:
    saved: list[SavedAnswerOut] = []
    for aq in attempt.attempt_questions:
        if aq.answer is not None and aq.answer.choice_id is not None:
            saved.append(
                SavedAnswerOut(
                    question_id=aq.question_id,
                    selected_choice_id=aq.answer.choice_id,
                )
            )
    return saved


def start_attempt(db: Session, quiz_id: UUID, student_id: UUID) -> StartAttemptOut:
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
    if not quiz.is_published:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce quiz n'est pas encore publié.",
        )

    now = datetime.now(timezone.utc)

    # Reprendre une tentative en cours non expirée en conservant les mêmes questions
    existing = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.answer
            ),
        )
        .filter(
            Attempt.quiz_id == quiz_id,
            Attempt.student_id == student_id,
            func.lower(Attempt.status) == AttemptStatus.IN_PROGRESS.value,
        )
        .order_by(Attempt.started_at.desc())
        .first()
    )

    if existing is not None:
        expires_utc = _compute_expires_at(existing, quiz)
        deadline_with_grace = expires_utc + timedelta(
            seconds=DEFAULT_NETWORK_GRACE_SECONDS
        )
        if now <= deadline_with_grace:
            remaining = max(0, int((expires_utc - now).total_seconds()))
            ordered_questions = [
                _to_student_question(aq.question) for aq in existing.attempt_questions
            ]
            return StartAttemptOut(
                attempt_id=existing.id,
                quiz_id=quiz.id,
                quiz_title=quiz.title,
                duration_minutes=quiz.duration,
                started_at=_ensure_utc(existing.started_at),
                expires_at=expires_utc,
                remaining_seconds=remaining,
                saved_answers=_saved_answers_list(existing),
                questions=ordered_questions,
            )
        existing.status = AttemptStatus.EXPIRED.value
        db.commit()

    chosen_questions = select_quiz_questions(quiz)
    if not chosen_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce quiz ne contient aucune question.",
        )

    attempt = Attempt(
        quiz_id=quiz.id,
        student_id=student_id,
        status=AttemptStatus.IN_PROGRESS.value,
        started_at=now,
        created_at=now,
        score=0,
    )
    for idx, q in enumerate(chosen_questions, start=1):
        attempt.attempt_questions.append(
            AttemptQuestion(question_id=q.id, question_order=idx)
        )

    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    expires_at = _compute_expires_at(attempt, quiz)
    return StartAttemptOut(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        duration_minutes=quiz.duration,
        started_at=_ensure_utc(attempt.started_at),
        expires_at=expires_at,
        remaining_seconds=max(0, int((expires_at - now).total_seconds())),
        saved_answers=[],
        questions=[_to_student_question(q) for q in chosen_questions],
    )


def get_active_attempt(
    db: Session, attempt_id: UUID, student_id: UUID
) -> ActiveAttemptOut:
    """Récupère une tentative appartenant à l'étudiant avec ses réponses sauvegardées."""
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.answer
            ),
        )
        .filter(Attempt.id == attempt_id)
        .first()
    )
    if attempt is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tentative introuvable."
        )
    if attempt.student_id != student_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cette tentative ne vous appartient pas.",
        )

    now = datetime.now(timezone.utc)
    quiz = attempt.quiz
    started_utc = _ensure_utc(attempt.started_at)
    expires_utc = _compute_expires_at(attempt, quiz)
    deadline_with_grace = expires_utc + timedelta(seconds=DEFAULT_NETWORK_GRACE_SECONDS)
    current_status = _normalize_status(attempt.status)

    if current_status == AttemptStatus.IN_PROGRESS and now > deadline_with_grace:
        attempt.status = AttemptStatus.EXPIRED.value
        current_status = AttemptStatus.EXPIRED
        db.commit()

    saved_answers = _saved_answers_list(attempt)

    if current_status != AttemptStatus.IN_PROGRESS:
        return ActiveAttemptOut(
            attempt_id=attempt.id,
            quiz_id=quiz.id,
            quiz_title=quiz.title,
            status=current_status,
            duration_minutes=quiz.duration,
            started_at=started_utc,
            expires_at=expires_utc,
            remaining_seconds=0,
            saved_answers=saved_answers,
            questions=[],
        )

    remaining = max(0, int((expires_utc - now).total_seconds()))
    ordered_questions = [
        _to_student_question(aq.question) for aq in attempt.attempt_questions
    ]

    return ActiveAttemptOut(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        status=AttemptStatus.IN_PROGRESS,
        duration_minutes=quiz.duration,
        started_at=started_utc,
        expires_at=expires_utc,
        remaining_seconds=remaining,
        saved_answers=saved_answers,
        questions=ordered_questions,
    )


def save_attempt_answer(
    db: Session, attempt_id: UUID, student_id: UUID, data: SaveAnswerIn
) -> SaveAnswerOut:
    """Enregistre ou met à jour une réponse via attempt_question_id (contraint UNIQUE)."""
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.answer
            ),
        )
        .filter(Attempt.id == attempt_id)
        .first()
    )
    if attempt is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tentative introuvable."
        )
    if attempt.student_id != student_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cette tentative ne vous appartient pas.",
        )
    if _normalize_status(attempt.status) != AttemptStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette tentative n'est plus en cours.",
        )

    now = datetime.now(timezone.utc)
    quiz = attempt.quiz
    if not is_submission_on_time(
        _ensure_utc(attempt.started_at),
        now,
        quiz.duration,
        DEFAULT_NETWORK_GRACE_SECONDS,
    ):
        attempt.status = AttemptStatus.EXPIRED.value
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Temps dépassé. Impossible d'enregistrer la réponse.",
        )

    aq = next(
        (
            item
            for item in attempt.attempt_questions
            if item.question_id == data.question_id
        ),
        None,
    )
    if aq is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cette question ne fait pas partie de cette tentative.",
        )

    if data.selected_choice_id is not None:
        valid_choice_ids = {c.id for c in aq.question.choices}
        if data.selected_choice_id not in valid_choice_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ce choix n'appartient pas à cette question.",
            )

    if aq.answer is not None:
        aq.answer.choice_id = data.selected_choice_id
        aq.answer.is_correct = None
        aq.answer.points_earned = 0
        aq.answer.answered_at = now
    else:
        aq.answer = AttemptAnswer(
            attempt_question_id=aq.id,
            choice_id=data.selected_choice_id,
            is_correct=None,
            points_earned=0,
            answered_at=now,
        )

    db.commit()
    return SaveAnswerOut(
        attempt_id=attempt.id,
        question_id=data.question_id,
        selected_choice_id=data.selected_choice_id,
        saved=True,
    )


def submit_attempt(
    db: Session, attempt_id: UUID, student_id: UUID, data: SubmitAttemptIn
) -> AttemptResultOut:
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.answer
            ),
        )
        .filter(Attempt.id == attempt_id)
        .first()
    )
    if attempt is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tentative introuvable."
        )
    if attempt.student_id != student_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cette tentative ne vous appartient pas.",
        )
    if _normalize_status(attempt.status) != AttemptStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette tentative a déjà été soumise ou a expiré.",
        )

    now = datetime.now(timezone.utc)
    quiz = attempt.quiz

    if not is_submission_on_time(
        _ensure_utc(attempt.started_at),
        now,
        quiz.duration,
        DEFAULT_NETWORK_GRACE_SECONDS,
    ):
        attempt.status = AttemptStatus.EXPIRED.value
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Temps dépassé (au-delà de la durée autorisée et de la marge réseau). Soumission refusée.",
        )

    # Fusionne les réponses déjà sauvegardées en BDD avec celles envoyées à la soumission
    effective_map: dict[UUID, UUID | None] = {
        aq.question_id: aq.answer.choice_id
        for aq in attempt.attempt_questions
        if aq.answer is not None
    }
    for submitted in data.answers:
        effective_map[submitted.question_id] = submitted.selected_choice_id

    wrong_deduction = _wrong_deduction(quiz.points_wrong)

    correct_count = 0
    wrong_count = 0
    total_score = 0.0

    for aq in attempt.attempt_questions:
        q = aq.question
        selected_id = effective_map.get(q.id)
        valid_choice_ids = {c.id for c in q.choices}
        correct_choice_id = next((c.id for c in q.choices if c.is_correct), None)

        if selected_id is None or selected_id not in valid_choice_ids:
            is_correct = False
            awarded = 0.0
            stored_choice_id = None
        elif selected_id == correct_choice_id:
            correct_count += 1
            is_correct = True
            awarded = _question_points(q, quiz)
            stored_choice_id = selected_id
        else:
            wrong_count += 1
            is_correct = False
            awarded = -wrong_deduction
            stored_choice_id = selected_id

        total_score += awarded

        if aq.answer is not None:
            aq.answer.choice_id = stored_choice_id
            aq.answer.is_correct = is_correct
            aq.answer.points_earned = awarded
            aq.answer.answered_at = aq.answer.answered_at or now
        else:
            aq.answer = AttemptAnswer(
                attempt_question_id=aq.id,
                choice_id=stored_choice_id,
                is_correct=is_correct,
                points_earned=awarded,
                answered_at=now if stored_choice_id is not None else None,
            )

    attempt.status = AttemptStatus.SUBMITTED.value
    attempt.submitted_at = now
    attempt.score = round(total_score, 2)

    db.commit()
    return _build_attempt_result(db, attempt.id)


def _rank_for_quiz(
    db: Session, quiz_id: UUID, attempt_id: UUID
) -> tuple[int | None, int]:
    submitted = (
        db.query(Attempt)
        .filter(
            Attempt.quiz_id == quiz_id,
            func.lower(Attempt.status) == AttemptStatus.SUBMITTED.value,
        )
        .all()
    )
    sorted_attempts = sorted(
        submitted,
        key=lambda a: (
            -float(a.score or 0.0),
            (
                int(
                    (
                        _ensure_utc(a.submitted_at) - _ensure_utc(a.started_at)
                    ).total_seconds()
                )
                if a.submitted_at
                else 10**9
            ),
        ),
    )
    for idx, item in enumerate(sorted_attempts, start=1):
        if item.id == attempt_id:
            return idx, len(sorted_attempts)
    return None, len(sorted_attempts)


def _build_attempt_result(db: Session, attempt_id: UUID) -> AttemptResultOut:
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.answer
            ),
        )
        .filter(Attempt.id == attempt_id)
        .first()
    )
    quiz = attempt.quiz
    elapsed = 0
    if attempt.submitted_at:
        elapsed = max(
            0,
            int(
                (
                    _ensure_utc(attempt.submitted_at) - _ensure_utc(attempt.started_at)
                ).total_seconds()
            ),
        )

    current_status = _normalize_status(attempt.status)
    is_submitted = current_status == AttemptStatus.SUBMITTED

    diff_stats: dict[str, dict[str, int]] = {}
    corrections: list[QuestionCorrectionOut] = []
    correct_count = 0
    wrong_count = 0
    blank_count = 0

    for aq in attempt.attempt_questions:
        q = aq.question
        diff = _normalize_difficulty_str(q.difficulty)
        if diff not in diff_stats:
            diff_stats[diff] = {"correct": 0, "total": 0}
        diff_stats[diff]["total"] += 1

        ans = aq.answer
        selected_id = ans.choice_id if ans is not None else None

        if is_submitted:
            if selected_id is None:
                blank_count += 1
            elif ans and ans.is_correct:
                correct_count += 1
                diff_stats[diff]["correct"] += 1
            else:
                wrong_count += 1

            choice_by_id = {c.id: c for c in q.choices}
            correct_choice = next((c for c in q.choices if c.is_correct), None)
            selected_choice = choice_by_id.get(selected_id) if selected_id else None

            corrections.append(
                QuestionCorrectionOut(
                    question_id=q.id,
                    prompt=q.question_text,
                    difficulty=diff,
                    selected_choice_id=selected_id,
                    selected_choice_label=(
                        selected_choice.choice_text if selected_choice else None
                    ),
                    correct_choice_id=correct_choice.id if correct_choice else None,
                    correct_choice_label=(
                        correct_choice.choice_text if correct_choice else None
                    ),
                    is_correct=bool(ans and ans.is_correct),
                    points_awarded=float(ans.points_earned or 0.0) if ans else 0.0,
                    explanation=q.explanation,
                )
            )

    breakdown = [
        DifficultyBreakdownOut(
            difficulty=d, correct=diff_stats[d]["correct"], total=diff_stats[d]["total"]
        )
        for d in ("EASY", "MEDIUM", "HARD")
        if d in diff_stats
    ]

    total_questions = len(attempt.attempt_questions)
    max_score = _compute_max_score(attempt, quiz)
    score_val = round(float(attempt.score or 0.0), 2) if is_submitted else 0.0
    success_percentage = (
        _compute_percentage(score_val, max_score) if is_submitted else 0.0
    )

    rank, total_participants = _rank_for_quiz(db, quiz.id, attempt.id)
    return AttemptResultOut(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        status=current_status,
        results_available=is_submitted,
        score=score_val,
        max_score=max_score,
        success_percentage=success_percentage,
        correct_count=correct_count,
        wrong_count=wrong_count,
        blank_count=blank_count,
        total_questions=total_questions,
        points_correct=float(quiz.points_correct or 0.0),
        points_wrong=-_wrong_deduction(quiz.points_wrong),
        points_unanswered=0.0,
        duration_minutes=quiz.duration,
        elapsed_seconds=elapsed,
        rank=rank if is_submitted else None,
        total_participants=total_participants,
        submitted_at=attempt.submitted_at,
        difficulty_breakdown=breakdown if is_submitted else [],
        corrections=corrections,
    )


def get_attempt_result(
    db: Session, attempt_id: UUID, current_user: User
) -> AttemptResultOut:
    attempt = (
        db.query(Attempt)
        .options(selectinload(Attempt.quiz))
        .filter(Attempt.id == attempt_id)
        .first()
    )
    if attempt is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Résultat introuvable."
        )

    is_owner_student = attempt.student_id == current_user.id
    is_quiz_teacher = (
        current_user.role or ""
    ).lower() == UserRole.TEACHER.value and attempt.quiz.teacher_id == current_user.id
    if not (is_owner_student or is_quiz_teacher):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès refusé à ce résultat.",
        )

    return _build_attempt_result(db, attempt_id)


def list_student_attempts(
    db: Session, student_id: UUID
) -> list[StudentAttemptSummaryOut]:
    attempts = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.question
            ),
        )
        .filter(
            Attempt.student_id == student_id,
            func.lower(Attempt.status) == AttemptStatus.SUBMITTED.value,
        )
        .order_by(Attempt.submitted_at.desc())
        .all()
    )
    results = []
    for a in attempts:
        rank, total = _rank_for_quiz(db, a.quiz_id, a.id)
        max_score = _compute_max_score(a, a.quiz)
        score_val = round(float(a.score or 0.0), 2)
        results.append(
            StudentAttemptSummaryOut(
                attempt_id=a.id,
                quiz_id=a.quiz_id,
                quiz_title=a.quiz.title,
                status=_normalize_status(a.status),
                score=score_val,
                max_score=max_score,
                percentage=_compute_percentage(score_val, max_score),
                rank=rank,
                total_participants=total,
                submitted_at=a.submitted_at,
            )
        )
    return results


def get_quiz_leaderboard(db: Session, quiz_id: UUID) -> QuizLeaderboardOut:
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if quiz is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Quiz introuvable."
        )

    attempts = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.student),
            selectinload(Attempt.attempt_questions).selectinload(
                AttemptQuestion.question
            ),
        )
        .filter(
            Attempt.quiz_id == quiz_id,
            func.lower(Attempt.status) == AttemptStatus.SUBMITTED.value,
        )
        .all()
    )

    best_by_student: dict[UUID, Attempt] = {}
    for a in attempts:
        prev = best_by_student.get(a.student_id)
        cur_score = float(a.score or 0.0)
        prev_score = float(prev.score or 0.0) if prev is not None else None
        if prev is None or cur_score > prev_score:
            best_by_student[a.student_id] = a

    ordered = sorted(
        best_by_student.values(),
        key=lambda a: (
            -float(a.score or 0.0),
            (
                int(
                    (
                        _ensure_utc(a.submitted_at) - _ensure_utc(a.started_at)
                    ).total_seconds()
                )
                if a.submitted_at
                else 10**9
            ),
        ),
    )

    entries: list[LeaderboardEntryOut] = []
    for idx, a in enumerate(ordered, start=1):
        elapsed = (
            max(
                0,
                int(
                    (
                        _ensure_utc(a.submitted_at) - _ensure_utc(a.started_at)
                    ).total_seconds()
                ),
            )
            if a.submitted_at
            else 0
        )
        score_val = round(float(a.score or 0.0), 2)
        max_score = _compute_max_score(a, quiz)
        entries.append(
            LeaderboardEntryOut(
                rank=idx,
                student_id=a.student_id,
                student_name=a.student.full_name,
                score=score_val,
                max_score=max_score,
                percentage=_compute_percentage(score_val, max_score),
                elapsed_seconds=elapsed,
                submitted_at=_ensure_utc(a.submitted_at or a.started_at),
            )
        )

    avg = round(sum(e.score for e in entries) / len(entries), 2) if entries else 0.0
    return QuizLeaderboardOut(
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        total_participants=len(entries),
        average_score=avg,
        entries=entries,
    )
