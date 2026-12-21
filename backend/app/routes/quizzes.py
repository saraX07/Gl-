from uuid import UUID

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.schemas.quiz import (
    ImportReportOut,
    QuestionIn,
    QuizIn,
    QuizSummaryOut,
    QuizTeacherDetailOut,
)
from app.security import get_current_user, require_role
from app.services.import_service import (
    bulk_add_questions_to_quiz,
    fetch_opentdb_preview,
    import_from_opentdb,
    import_questions_to_quiz,
)
from app.services.quiz_service import (
    create_quiz,
    delete_quiz,
    get_teacher_quiz_detail,
    list_published_quizzes,
    list_teacher_quizzes,
    set_quiz_published,
    update_quiz,
)

router = APIRouter(prefix="/api/quizzes", tags=["Quiz"])


class PublishPayload(BaseModel):
    is_published: bool


@router.get("/teacher", response_model=list[QuizSummaryOut])
def get_my_quizzes(
    category: str | None = Query(default=None),
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Liste les quiz créés par l'enseignant connecté (filtrable par catégorie)."""
    return list_teacher_quizzes(db, current_user.id, category=category)


@router.get("/available", response_model=list[QuizSummaryOut])
def get_available_quizzes(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Liste tous les quiz publiés disponibles pour les étudiants."""
    return list_published_quizzes(db)


@router.get("/teacher/{quiz_id}", response_model=QuizTeacherDetailOut)
def get_my_quiz_detail(
    quiz_id: UUID,
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Renvoie le détail complet d'un quiz (avec bonnes réponses) à son enseignant."""
    return get_teacher_quiz_detail(db, quiz_id, current_user.id)


@router.post(
    "",
    response_model=QuizTeacherDetailOut,
    status_code=status.HTTP_201_CREATED,
)
def create_new_quiz(
    payload: QuizIn,
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Crée un nouveau quiz avec son barème, son tirage et ses questions."""
    return create_quiz(db, current_user.id, payload)


@router.put("/{quiz_id}", response_model=QuizTeacherDetailOut)
def edit_quiz(
    quiz_id: UUID,
    payload: QuizIn,
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Met à jour un quiz appartenant à l'enseignant connecté."""
    return update_quiz(db, quiz_id, current_user.id, payload)


@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_quiz(
    quiz_id: UUID,
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Supprime définitivement un quiz appartenant à l'enseignant connecté."""
    delete_quiz(db, quiz_id, current_user.id)


@router.patch("/{quiz_id}/publish", response_model=QuizSummaryOut)
def toggle_publish(
    quiz_id: UUID,
    payload: PublishPayload,
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Publie ou dépublie un quiz."""
    return set_quiz_published(db, quiz_id, current_user.id, payload.is_published)


@router.post("/{quiz_id}/import", response_model=ImportReportOut)
async def import_quiz_questions(
    quiz_id: UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Importe des questions depuis un fichier CSV ou JSON en mémoire."""
    raw_bytes = await file.read()
    return import_questions_to_quiz(
        db, quiz_id, current_user.id, file.filename or "", raw_bytes
    )


@router.get("/opentdb/preview")
def preview_opentdb_questions(
    amount: int = Query(default=5, ge=1, le=20),
    difficulty: str | None = Query(default=None),
    _: User = Depends(require_role(UserRole.TEACHER.value)),
):
    """Récupère des questions tech depuis Open Trivia DB pour prévisualisation/sélection."""
    return fetch_opentdb_preview(amount=amount, difficulty=difficulty)


@router.post("/{quiz_id}/questions/bulk", response_model=ImportReportOut)
def bulk_add_questions(
    quiz_id: UUID,
    questions: list[QuestionIn],
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Ajoute au quiz uniquement les questions sélectionnées par l'enseignant."""
    return bulk_add_questions_to_quiz(db, quiz_id, current_user.id, questions)


@router.post("/{quiz_id}/import-opentdb", response_model=ImportReportOut)
def import_quiz_opentdb(
    quiz_id: UUID,
    amount: int = Query(default=5, ge=1, le=20),
    difficulty: str | None = Query(default=None),
    current_user: User = Depends(require_role(UserRole.TEACHER.value)),
    db: Session = Depends(get_db),
):
    """Importe des questions tech depuis l'API gratuite Open Trivia DB."""
    return import_from_opentdb(db, quiz_id, current_user.id, amount, difficulty)
