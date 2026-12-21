import os

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.schemas.user import RegisterRequest
from app.security import hash_password, verify_password


def _verify_teacher_secret_code(role: str, secret_code: str | None) -> None:
    """Vérifie le code secret si l'utilisateur a le rôle Enseignant."""
    if role == UserRole.TEACHER.value:
        expected_code = os.getenv("TEACHER_SECRET_CODE", "quizArena2026").strip()
        provided_code = (secret_code or "").strip()
        if not expected_code or provided_code != expected_code:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Code secret enseignant requis ou invalide.",
            )


def register_user(db: Session, data: RegisterRequest) -> User:
    """Crée un nouvel utilisateur après vérification du code enseignant et de l'email."""
    _verify_teacher_secret_code(data.role.value, data.secret_code)

    normalized_email = data.email.strip().lower()

    existing_user = db.query(User).filter(User.email == normalized_email).first()
    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Un compte existe déjà avec cet email.",
        )

    user = User(
        full_name=data.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(data.password),
        role=data.role.value,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(
    db: Session, email: str, password: str, secret_code: str | None = None
) -> User:
    """Vérifie les identifiants et le code secret enseignant si nécessaire."""
    normalized_email = email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()

    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect.",
        )

    _verify_teacher_secret_code(user.role, secret_code)
    return user
