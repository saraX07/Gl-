import random
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.models.attempt import (
    Attempt,
    AttemptAnswer,
    AttemptQuestion,
    AttemptStatus,
)
from app.models.question import Question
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


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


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

    by_diff = {"EASY": [], "MEDIUM": [], "HARD": []}
    for q in questions:
        by_diff.setdefault(q.difficulty, []).append(q)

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


def is_submission_on_time(
    started_at: datetime,
    submitted_at: datetime,
    duration_minutes: int,
    network_grace_seconds: int,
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
    """Calcule le score pondéré selon le barème du quiz."""
    raw = (correct_count * points_correct) - (wrong_count * points_wrong)
    return round(raw, 2)


def start_attempt(db: Session, quiz_id: int, student_id: int) -> StartAttemptOut:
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

    # Reprendre une tentative en cours non expirée en gardant les mêmes questions
    existing = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices)
        )
        .filter(
            Attempt.quiz_id == quiz_id,
            Attempt.student_id == student_id,
            Attempt.status == AttemptStatus.IN_PROGRESS.value,
        )
        .order_by(Attempt.started_at.desc())
        .first()
    )

    if existing is not None:
        expires_utc = _ensure_utc(existing.expires_at)
        if now <= expires_utc:
            remaining = max(0, int((expires_utc - now).total_seconds()))
            ordered_questions = [aq.question for aq in existing.attempt_questions]
            return StartAttemptOut(
                attempt_id=existing.id,
                quiz_id=quiz.id,
                quiz_title=quiz.title,
                duration_minutes=quiz.duration_minutes,
                started_at=_ensure_utc(existing.started_at),
                expires_at=expires_utc,
                remaining_seconds=remaining,
                questions=ordered_questions,
            )
        existing.status = AttemptStatus.EXPIRED.value
        db.commit()

    chosen_questions = select_random_questions_by_difficulty(
        quiz.questions, quiz.easy_count, quiz.medium_count, quiz.hard_count
    )
    if not chosen_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce quiz ne contient aucune question.",
        )

    expires_at = now + timedelta(minutes=quiz.duration_minutes)
    attempt = Attempt(
        quiz_id=quiz.id,
        student_id=student_id,
        status=AttemptStatus.IN_PROGRESS.value,
        started_at=now,
        expires_at=expires_at,
        max_score=round(len(chosen_questions) * quiz.points_correct, 2),
    )
    for idx, q in enumerate(chosen_questions):
        attempt.attempt_questions.append(
            AttemptQuestion(question_id=q.id, display_order=idx)
        )

    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    return StartAttemptOut(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        duration_minutes=quiz.duration_minutes,
        started_at=now,
        expires_at=expires_at,
        remaining_seconds=quiz.duration_minutes * 60,
        questions=chosen_questions,
    )


def _compute_percentage(score: float, max_score: float) -> float:
    if max_score <= 0:
        return 0.0
    return round((max(0.0, score) / max_score) * 100, 1)


def get_active_attempt(
    db: Session, attempt_id: int, student_id: int
) -> ActiveAttemptOut:
    """Récupère une tentative appartenant à l'étudiant avec ses réponses sauvegardées."""
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.answers),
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
    expires_utc = _ensure_utc(attempt.expires_at)
    deadline_with_grace = expires_utc + timedelta(seconds=quiz.network_grace_seconds)

    if attempt.status == AttemptStatus.IN_PROGRESS.value and now > deadline_with_grace:
        attempt.status = AttemptStatus.EXPIRED.value
        db.commit()

    saved_answers = [
        SavedAnswerOut(
            question_id=a.question_id,
            selected_choice_id=a.selected_choice_id,
        )
        for a in attempt.answers
    ]

    if attempt.status != AttemptStatus.IN_PROGRESS.value:
        return ActiveAttemptOut(
            attempt_id=attempt.id,
            quiz_id=quiz.id,
            quiz_title=quiz.title,
            status=AttemptStatus(attempt.status),
            duration_minutes=quiz.duration_minutes,
            started_at=started_utc,
            expires_at=expires_utc,
            remaining_seconds=0,
            saved_answers=saved_answers,
            questions=[],
        )

    remaining = max(0, int((expires_utc - now).total_seconds()))
    ordered_questions = [aq.question for aq in attempt.attempt_questions]

    return ActiveAttemptOut(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        status=AttemptStatus.IN_PROGRESS,
        duration_minutes=quiz.duration_minutes,
        started_at=started_utc,
        expires_at=expires_utc,
        remaining_seconds=remaining,
        saved_answers=saved_answers,
        questions=ordered_questions,
    )


def save_attempt_answer(
    db: Session, attempt_id: int, student_id: int, data: SaveAnswerIn
) -> SaveAnswerOut:
    """Enregistre ou met à jour la réponse d'un étudiant pendant une tentative active."""
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.answers),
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
    if attempt.status != AttemptStatus.IN_PROGRESS.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette tentative n'est plus en cours.",
        )

    now = datetime.now(timezone.utc)
    quiz = attempt.quiz
    if not is_submission_on_time(
        attempt.started_at, now, quiz.duration_minutes, quiz.network_grace_seconds
    ):
        attempt.status = AttemptStatus.EXPIRED.value
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Temps dépassé. Impossible d'enregistrer la réponse.",
        )

    question_by_id = {aq.question_id: aq.question for aq in attempt.attempt_questions}
    question = question_by_id.get(data.question_id)
    if question is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cette question ne fait pas partie de cette tentative.",
        )

    if data.selected_choice_id is not None:
        valid_choice_ids = {c.id for c in question.choices}
        if data.selected_choice_id not in valid_choice_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ce choix n'appartient pas à cette question.",
            )

    existing_answer = next(
        (a for a in attempt.answers if a.question_id == data.question_id), None
    )
    if existing_answer is not None:
        existing_answer.selected_choice_id = data.selected_choice_id
        existing_answer.is_correct = False
        existing_answer.points_awarded = 0.0
    else:
        attempt.answers.append(
            AttemptAnswer(
                question_id=data.question_id,
                selected_choice_id=data.selected_choice_id,
                is_correct=False,
                points_awarded=0.0,
            )
        )

    db.commit()
    return SaveAnswerOut(
        attempt_id=attempt.id,
        question_id=data.question_id,
        selected_choice_id=data.selected_choice_id,
        saved=True,
    )


def submit_attempt(
    db: Session, attempt_id: int, student_id: int, data: SubmitAttemptIn
) -> AttemptResultOut:
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.answers),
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
    if attempt.status != AttemptStatus.IN_PROGRESS.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette tentative a déjà été soumise ou a expiré.",
        )

    now = datetime.now(timezone.utc)
    quiz = attempt.quiz

    if not is_submission_on_time(
        attempt.started_at, now, quiz.duration_minutes, quiz.network_grace_seconds
    ):
        attempt.status = AttemptStatus.EXPIRED.value
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Temps dépassé (au-delà de la durée autorisée et de la marge réseau). Soumission refusée.",
        )

    # Fusionne les réponses déjà sauvegardées côté serveur avec celles envoyées à la soumission
    existing_by_qid = {a.question_id: a for a in attempt.answers}
    effective_map = {a.question_id: a.selected_choice_id for a in attempt.answers}
    for submitted in data.answers:
        effective_map[submitted.question_id] = submitted.selected_choice_id

    correct_count = 0
    wrong_count = 0
    blank_count = 0

    for aq in attempt.attempt_questions:
        q = aq.question
        selected_id = effective_map.get(q.id)
        valid_choice_ids = {c.id for c in q.choices}
        correct_choice_id = next((c.id for c in q.choices if c.is_correct), None)

        if selected_id is None or selected_id not in valid_choice_ids:
            blank_count += 1
            is_correct = False
            awarded = 0.0
            stored_choice_id = None
        elif selected_id == correct_choice_id:
            correct_count += 1
            is_correct = True
            awarded = quiz.points_correct
            stored_choice_id = selected_id
        else:
            wrong_count += 1
            is_correct = False
            awarded = -quiz.points_wrong
            stored_choice_id = selected_id

        existing_answer = existing_by_qid.get(q.id)
        if existing_answer is not None:
            existing_answer.selected_choice_id = stored_choice_id
            existing_answer.is_correct = is_correct
            existing_answer.points_awarded = awarded
        else:
            attempt.answers.append(
                AttemptAnswer(
                    question_id=q.id,
                    selected_choice_id=stored_choice_id,
                    is_correct=is_correct,
                    points_awarded=awarded,
                )
            )

    total_q = len(attempt.attempt_questions)
    attempt.status = AttemptStatus.SUBMITTED.value
    attempt.submitted_at = now
    attempt.correct_count = correct_count
    attempt.wrong_count = wrong_count
    attempt.blank_count = blank_count
    attempt.max_score = round(total_q * quiz.points_correct, 2)
    attempt.score = calculate_weighted_score(
        correct_count, wrong_count, quiz.points_correct, quiz.points_wrong
    )

    db.commit()
    return _build_attempt_result(db, attempt.id)


def _rank_for_quiz(db: Session, quiz_id: int, attempt_id: int) -> tuple[int | None, int]:
    submitted = (
        db.query(Attempt)
        .filter(
            Attempt.quiz_id == quiz_id,
            Attempt.status == AttemptStatus.SUBMITTED.value,
        )
        .all()
    )
    sorted_attempts = sorted(
        submitted,
        key=lambda a: (
            -a.score,
            int(
                (
                    _ensure_utc(a.submitted_at) - _ensure_utc(a.started_at)
                ).total_seconds()
            )
            if a.submitted_at
            else 10**9,
        ),
    )
    for idx, item in enumerate(sorted_attempts, start=1):
        if item.id == attempt_id:
            return idx, len(sorted_attempts)
    return None, len(sorted_attempts)


def _build_attempt_result(db: Session, attempt_id: int) -> AttemptResultOut:
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.quiz),
            selectinload(Attempt.attempt_questions)
            .selectinload(AttemptQuestion.question)
            .selectinload(Question.choices),
            selectinload(Attempt.answers).selectinload(AttemptAnswer.question),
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

    answer_by_qid = {a.question_id: a for a in attempt.answers}
    diff_stats: dict[str, dict[str, int]] = {}
    corrections: list[QuestionCorrectionOut] = []
    is_submitted = attempt.status == AttemptStatus.SUBMITTED.value

    for aq in attempt.attempt_questions:
        q = aq.question
        diff = q.difficulty
        if diff not in diff_stats:
            diff_stats[diff] = {"correct": 0, "total": 0}
        diff_stats[diff]["total"] += 1
        ans = answer_by_qid.get(aq.question_id)
        if ans and ans.is_correct:
            diff_stats[diff]["correct"] += 1

        # Sécurité : on ne dévoile les bonnes réponses et explications qu'après soumission
        if is_submitted:
            choice_by_id = {c.id: c for c in q.choices}
            correct_choice = next((c for c in q.choices if c.is_correct), None)
            selected_id = ans.selected_choice_id if ans else None
            selected_choice = choice_by_id.get(selected_id) if selected_id else None

            corrections.append(
                QuestionCorrectionOut(
                    question_id=q.id,
                    prompt=q.prompt,
                    difficulty=q.difficulty,
                    selected_choice_id=selected_id,
                    selected_choice_label=selected_choice.label
                    if selected_choice
                    else None,
                    correct_choice_id=correct_choice.id if correct_choice else None,
                    correct_choice_label=correct_choice.label
                    if correct_choice
                    else None,
                    is_correct=bool(ans and ans.is_correct),
                    points_awarded=ans.points_awarded if ans else 0.0,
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
    success_percentage = (
        round((attempt.correct_count / total_questions) * 100, 1)
        if total_questions > 0
        else 0.0
    )

    rank, total_participants = _rank_for_quiz(db, quiz.id, attempt.id)
    return AttemptResultOut(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        status=AttemptStatus(attempt.status),
        results_available=is_submitted,
        score=attempt.score if is_submitted else 0.0,
        max_score=attempt.max_score,
        success_percentage=success_percentage if is_submitted else 0.0,
        correct_count=attempt.correct_count if is_submitted else 0,
        wrong_count=attempt.wrong_count if is_submitted else 0,
        blank_count=attempt.blank_count if is_submitted else 0,
        total_questions=total_questions,
        points_correct=quiz.points_correct,
        points_wrong=quiz.points_wrong,
        points_unanswered=0.0,
        duration_minutes=quiz.duration_minutes,
        elapsed_seconds=elapsed,
        rank=rank if is_submitted else None,
        total_participants=total_participants,
        submitted_at=attempt.submitted_at,
        difficulty_breakdown=breakdown if is_submitted else [],
        corrections=corrections,
    )


def get_attempt_result(
    db: Session, attempt_id: int, current_user: User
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
        current_user.role == UserRole.TEACHER.value
        and attempt.quiz.teacher_id == current_user.id
    )
    if not (is_owner_student or is_quiz_teacher):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès refusé à ce résultat.",
        )

    return _build_attempt_result(db, attempt_id)


def list_student_attempts(
    db: Session, student_id: int
) -> list[StudentAttemptSummaryOut]:
    attempts = (
        db.query(Attempt)
        .options(selectinload(Attempt.quiz))
        .filter(
            Attempt.student_id == student_id,
            Attempt.status == AttemptStatus.SUBMITTED.value,
        )
        .order_by(Attempt.submitted_at.desc())
        .all()
    )
    results = []
    for a in attempts:
        rank, total = _rank_for_quiz(db, a.quiz_id, a.id)
        results.append(
            StudentAttemptSummaryOut(
                attempt_id=a.id,
                quiz_id=a.quiz_id,
                quiz_title=a.quiz.title,
                status=AttemptStatus(a.status),
                score=a.score,
                max_score=a.max_score,
                percentage=_compute_percentage(a.score, a.max_score),
                rank=rank,
                total_participants=total,
                submitted_at=a.submitted_at,
            )
        )
    return results


def get_quiz_leaderboard(db: Session, quiz_id: int) -> QuizLeaderboardOut:
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if quiz is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Quiz introuvable."
        )

    attempts = (
        db.query(Attempt)
        .options(selectinload(Attempt.student))
        .filter(
            Attempt.quiz_id == quiz_id,
            Attempt.status == AttemptStatus.SUBMITTED.value,
        )
        .all()
    )

    # Meilleure tentative par étudiant (ou toutes triées; ici 1 entrée par étudiant = meilleur score)
    best_by_student: dict[int, Attempt] = {}
    for a in attempts:
        prev = best_by_student.get(a.student_id)
        if prev is None or a.score > prev.score:
            best_by_student[a.student_id] = a

    ordered = sorted(
        best_by_student.values(),
        key=lambda a: (
            -a.score,
            int(
                (
                    _ensure_utc(a.submitted_at) - _ensure_utc(a.started_at)
                ).total_seconds()
            )
            if a.submitted_at
            else 10**9,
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
        entries.append(
            LeaderboardEntryOut(
                rank=idx,
                student_id=a.student_id,
                student_name=a.student.full_name,
                score=a.score,
                max_score=a.max_score,
                percentage=_compute_percentage(a.score, a.max_score),
                elapsed_seconds=elapsed,
                submitted_at=a.submitted_at or a.started_at,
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
