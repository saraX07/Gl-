from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.schemas.attempt import (
    ActiveAttemptOut,
    AttemptResultOut,
    QuizLeaderboardOut,
    SaveAnswerIn,
    SaveAnswerOut,
    StartAttemptOut,
    StudentAttemptSummaryOut,
    SubmitAttemptIn,
)
from app.security import get_current_user, require_role
from app.services.attempt_service import (
    get_active_attempt,
    get_attempt_result,
    get_quiz_leaderboard,
    list_student_attempts,
    save_attempt_answer,
    start_attempt,
    submit_attempt,
)

router = APIRouter(prefix="/api", tags=["Tentatives & Classement"])


@router.post(
    "/attempts/start/{quiz_id}",
    response_model=StartAttemptOut,
    status_code=status.HTTP_201_CREATED,
)
def start_quiz_attempt(
    quiz_id: UUID,
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Démarre ou reprend une tentative chronométrée sans exposer les corrigés."""
    return start_attempt(db, quiz_id, current_user.id)


@router.post("/attempts/{attempt_id}/submit", response_model=AttemptResultOut)
def submit_quiz_attempt(
    attempt_id: UUID,
    payload: SubmitAttemptIn,
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Soumet les réponses, vérifie le chrono côté serveur et corrige automatiquement."""
    return submit_attempt(db, attempt_id, current_user.id, payload)


@router.get("/attempts/me", response_model=list[StudentAttemptSummaryOut])
def get_my_attempts(
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Liste les tentatives soumises de l'étudiant connecté."""
    return list_student_attempts(db, current_user.id)


@router.get("/attempts/{attempt_id}", response_model=ActiveAttemptOut)
def get_attempt_detail(
    attempt_id: UUID,
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Récupère une tentative active avec les réponses sauvegardées (sans corrigés)."""
    return get_active_attempt(db, attempt_id, current_user.id)


@router.put("/attempts/{attempt_id}/answers", response_model=SaveAnswerOut)
def save_answer(
    attempt_id: UUID,
    payload: SaveAnswerIn,
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Sauvegarde ou met à jour la réponse choisie pendant une tentative en cours."""
    return save_attempt_answer(db, attempt_id, current_user.id, payload)


@router.get("/attempts/{attempt_id}/result", response_model=AttemptResultOut)
def get_result(
    attempt_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Renvoie le résultat détaillé d'une tentative."""
    return get_attempt_result(db, attempt_id, current_user)


@router.get("/quizzes/{quiz_id}/leaderboard", response_model=QuizLeaderboardOut)
def leaderboard(
    quiz_id: UUID,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Renvoie le classement trié par score d'un quiz."""
    return get_quiz_leaderboard(db, quiz_id)
