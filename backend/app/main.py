import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.attempts import router as attempts_router
from app.routes.auth import router as auth_router
from app.routes.quizzes import router as quizzes_router
from app.routes.student import router as student_router

load_dotenv()

app = FastAPI(title="QuizArena API", version="0.1.0")

# Configuration CORS stricte (localhost en dev + URL du frontend déployé en prod)
raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
allowed_origins = [
    origin.strip() for origin in raw_origins.split(",") if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Système"])
def health_check():
    """Route légère utilisée pour vérifier la disponibilité et gérer le cold start."""
    return {"status": "ok"}


app.include_router(auth_router)
app.include_router(quizzes_router)
app.include_router(attempts_router)
app.include_router(student_router)
