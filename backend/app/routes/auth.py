from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.user import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.security import create_access_token, get_current_user
from app.services.auth_service import authenticate_user, register_user

router = APIRouter(prefix="/api/auth", tags=["Authentification"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Inscrit un Enseignant ou un Étudiant et renvoie un token JWT."""
    user = register_user(db, payload)
    token = create_access_token(user_id=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Connecte un utilisateur et renvoie un token JWT."""
    user = authenticate_user(
        db, payload.email, payload.password, payload.secret_code
    )
    token = create_access_token(user_id=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Renvoie le profil de l'utilisateur connecté."""
    return current_user


@router.post("/logout")
def logout():
    """Déconnexion côté client (suppression du token JWT)."""
    return {"message": "Déconnexion réussie."}
