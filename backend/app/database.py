import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Charge explicitement backend/.env quel que soit le dossier d'exécution
ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)


def normalize_database_url(url: str) -> str:
    """Force le driver psycopg2 (installé via psycopg2-binary) pour SQLAlchemy 2.1+."""
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        return cleaned.replace("postgres://", "postgresql+psycopg2://", 1)
    if cleaned.startswith("postgresql://"):
        return cleaned.replace("postgresql://", "postgresql+psycopg2://", 1)
    return cleaned


def build_connect_args(url: str) -> dict:
    """Configure les options de connexion selon le SGBD (PostgreSQL Supabase ou SQLite test)."""
    if url.startswith("sqlite"):
        return {"check_same_thread": False}

    # Supabase exige SSL sur PostgreSQL distant
    is_local = "localhost" in url or "127.0.0.1" in url
    if url.startswith("postgresql") and "sslmode=" not in url and not is_local:
        return {"sslmode": "require"}

    return {}


RAW_DATABASE_URL = os.getenv("DATABASE_URL", "")
if not RAW_DATABASE_URL.strip():
    raise RuntimeError(
        "DATABASE_URL est manquante. Copiez backend/.env.example en backend/.env "
        "et renseignez l'URL PostgreSQL de votre projet Supabase."
    )

DATABASE_URL = normalize_database_url(RAW_DATABASE_URL)
connect_args = build_connect_args(DATABASE_URL)

engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Fournit une session SQLAlchemy par requête et la ferme proprement ensuite."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
