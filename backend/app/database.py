import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Charge les variables depuis backend/.env si le fichier existe
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./quizarena_local.db")

# SQLite nécessite check_same_thread=False ; PostgreSQL (Supabase) n'en a pas besoin
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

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
