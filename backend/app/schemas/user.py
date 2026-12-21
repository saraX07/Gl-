from datetime import datetime
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

from app.models.user import UserRole


class RegisterRequest(BaseModel):
    """Données validées pour l'inscription d'un utilisateur."""

    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: UserRole
    secret_code: str | None = Field(default=None, max_length=128)

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @model_validator(mode="after")
    def validate_student_email_domain(self):
        if self.role == UserRole.STUDENT:
            normalized_email = str(self.email).strip().lower()
            if not normalized_email.endswith("@estin.dz"):
                raise ValueError(
                    "L'adresse email d'un étudiant doit être de la forme nom@estin.dz."
                )
        return self


class LoginRequest(BaseModel):
    """Données validées pour la connexion."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)
    secret_code: str | None = Field(default=None, max_length=128)


class UserResponse(BaseModel):
    """Données publiques d'un utilisateur (sans mot de passe)."""

    id: UUID
    full_name: str
    email: EmailStr
    role: UserRole
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    """Réponse renvoyée après inscription ou connexion réussie."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse
