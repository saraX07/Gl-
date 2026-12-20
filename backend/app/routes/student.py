from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.schemas.attempt import StartAttemptOut
from app.schemas.student import (
    StudentDashboardOut,
    StudentQuizDetailOut,
    StudentQuizOut,
)
from app.security import require_role
from app.services.attempt_service import start_attempt
from app.services.student_service import (
    get_student_dashboard,
    get_student_quiz_detail,
    list_student_quizzes,
)

router = APIRouter(prefix="/api", tags=["Étudiant"])


@router.get("/student/dashboard", response_model=StudentDashboardOut)
def student_dashboard(
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Renvoie le tableau de bord agrégé de l'étudiant connecté."""
    return get_student_dashboard(db, current_user)


@router.get("/student/quizzes", response_model=list[StudentQuizOut])
def student_quizzes(
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Liste les quiz publiés avec le nom de l'enseignant, barème et statut."""
    return list_student_quizzes(db, current_user.id)


@router.get("/student/quizzes/{quiz_id}", response_model=StudentQuizDetailOut)
def student_quiz_detail(
    quiz_id: UUID,
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Renvoie les détails et consignes d'un quiz publié sans exposer les questions."""
    return get_student_quiz_detail(db, quiz_id, current_user.id)


@router.post(
    "/quizzes/{quiz_id}/start",
    response_model=StartAttemptOut,
    status_code=status.HTTP_201_CREATED,
)
def start_quiz_from_student_route(
    quiz_id: UUID,
    current_user: User = Depends(require_role(UserRole.STUDENT.value)),
    db: Session = Depends(get_db),
):
    """Alias contractuel réutilisant le service de démarrage de tentative existant."""
    return start_attempt(db, quiz_id, current_user.id)
