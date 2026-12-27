import os

# Configure test-only environment defaults before any test imports app modules
# (database settings, JWT initialization, and teacher secret verification).
os.environ.setdefault("DATABASE_URL", "sqlite:///./test_conftest.db")
os.environ.setdefault("JWT_SECRET_KEY", "quizArena2026")
os.environ.setdefault("TEACHER_SECRET_CODE", "quizArena2026")
