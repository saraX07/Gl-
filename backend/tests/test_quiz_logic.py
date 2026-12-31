import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models.question import DifficultyLevel, Question
from app.services.attempt_service import (
    calculate_weighted_score,
    is_submission_on_time,
    select_random_questions_by_difficulty,
)
from app.services.import_service import parse_dirty_csv, parse_dirty_json

SQLALCHEMY_TEST_URL = "sqlite:///./test_quizarena.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_test_db():
    previous_override = app.dependency_overrides.get(get_db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

    if previous_override is not None:
        app.dependency_overrides[get_db] = previous_override
    else:
        app.dependency_overrides.pop(get_db, None)


client = TestClient(app)


# --- Tests unitaires métier pur ---


def test_calculate_weighted_score():
    # Fonctionne aussi bien avec points_wrong positif ou négatif (-0.5 déduit toujours 0.5)
    assert calculate_weighted_score(4, 1, 2.0, 0.5) == 7.5
    assert calculate_weighted_score(4, 1, 2.0, -0.5) == 7.5
    assert calculate_weighted_score(0, 2, 2.0, -0.5) == -1.0
    assert calculate_weighted_score(0, 2, 2.0, 0.5) == -1.0


def test_is_submission_on_time_respects_grace_margin():
    start = datetime(2026, 12, 19, 10, 0, 0, tzinfo=timezone.utc)
    on_time = start + timedelta(minutes=15, seconds=15)
    late = start + timedelta(minutes=15, seconds=16)

    assert is_submission_on_time(start, on_time, 15, 15) is True
    assert is_submission_on_time(start, late, 15, 15) is False


def test_select_random_questions_by_difficulty():
    qid = uuid.uuid4()
    bank = [
        Question(
            id=uuid.uuid4(),
            quiz_id=qid,
            question_text="E1",
            difficulty=DifficultyLevel.EASY.value,
        ),
        Question(
            id=uuid.uuid4(),
            quiz_id=qid,
            question_text="E2",
            difficulty=DifficultyLevel.EASY.value,
        ),
        Question(
            id=uuid.uuid4(),
            quiz_id=qid,
            question_text="M1",
            difficulty=DifficultyLevel.MEDIUM.value,
        ),
        Question(
            id=uuid.uuid4(),
            quiz_id=qid,
            question_text="H1",
            difficulty=DifficultyLevel.HARD.value,
        ),
        Question(
            id=uuid.uuid4(),
            quiz_id=qid,
            question_text="H2",
            difficulty=DifficultyLevel.HARD.value,
        ),
    ]
    selected = select_random_questions_by_difficulty(bank, 1, 1, 1)
    assert len(selected) == 3
    diffs = {q.difficulty for q in selected}
    assert diffs == {"EASY", "MEDIUM", "HARD"}


def test_parse_dirty_csv_cleans_and_reports_errors():
    dirty_csv = (
        "prompt ; difficulty ; choice_a ; choice_b ; choice_c ; correct\n"
        "  Combien de couches OSI ? ; Facile ; 5 ; 7 ; 4 ; B \n"
        "KO ; Facile ; A ; B ; ; A\n"
        "Question valide ? ; Inconnue ; Oui ; Non ; ; A\n"
    )
    questions, report = parse_dirty_csv(dirty_csv)
    assert report.total_rows == 3
    assert report.imported_count == 1
    assert report.rejected_count == 2
    assert len(questions) == 1
    assert questions[0].difficulty == DifficultyLevel.EASY


def test_parse_dirty_json_cleans_and_reports_errors():
    dirty_json = """
    [
      {"prompt": "Port HTTPS ?", "difficulty": "moyen", "choices": ["80", "443"], "correct": "B"},
      {"prompt": "Q invalide", "difficulty": "hard", "choices": ["Seul"]}
    ]
    """
    questions, report = parse_dirty_json(dirty_json)
    assert report.total_rows == 2
    assert report.imported_count == 1
    assert report.rejected_count == 1
    assert questions[0].difficulty == DifficultyLevel.MEDIUM


# --- Tests d'intégration API ---


def test_full_quiz_flow_no_answers_leaked_and_leaderboard():
    t_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Prof Test",
            "email": "prof@test.dz",
            "password": "password123",
            "role": "teacher",
            "secret_code": "quizArena2026",
        },
    )
    t_token = t_res.json()["access_token"]
    t_headers = {"Authorization": f"Bearer {t_token}"}

    q_res = client.post(
        "/api/quizzes",
        headers=t_headers,
        json={
            "title": "Quiz Réseaux",
            "description": "Test",
            "duration_minutes": 10,
            "network_grace_seconds": 15,
            "points_correct": 2.0,
            "points_wrong": -0.5,
            "easy_count": 1,
            "medium_count": 0,
            "hard_count": 0,
            "questions": [
                {
                    "prompt": "Port HTTP ?",
                    "difficulty": "EASY",
                    "choices": [
                        {"label": "80", "is_correct": True},
                        {"label": "443", "is_correct": False},
                    ],
                }
            ],
        },
    )
    assert q_res.status_code == 201
    quiz_id = q_res.json()["id"]
    assert q_res.json()["points_wrong"] == -0.5

    pub = client.patch(
        f"/api/quizzes/{quiz_id}/publish",
        headers=t_headers,
        json={"is_published": True},
    )
    assert pub.status_code == 200

    s_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Etud Test",
            "email": "etud@estin.dz",
            "password": "password123",
            "role": "student",
        },
    )
    s_headers = {"Authorization": f"Bearer {s_res.json()['access_token']}"}

    start = client.post(f"/api/attempts/start/{quiz_id}", headers=s_headers)
    assert start.status_code == 201
    start_data = start.json()
    assert "is_correct" not in str(start_data)

    question = start_data["questions"][0]
    choice_80 = next(c for c in question["choices"] if c["label"] == "80")

    submit = client.post(
        f"/api/attempts/{start_data['attempt_id']}/submit",
        headers=s_headers,
        json={
            "answers": [
                {"question_id": question["id"], "selected_choice_id": choice_80["id"]}
            ]
        },
    )
    assert submit.status_code == 200
    submit_data = submit.json()
    assert submit_data["score"] == 2.0
    assert submit_data["rank"] == 1
    assert submit_data["success_percentage"] == 100.0
    assert submit_data["results_available"] is True
    assert len(submit_data["corrections"]) == 1
    assert submit_data["corrections"][0]["correct_choice_label"] == "80"
    assert submit_data["corrections"][0]["selected_choice_label"] == "80"
    assert submit_data["corrections"][0]["is_correct"] is True

    lb = client.get(f"/api/quizzes/{quiz_id}/leaderboard", headers=s_headers)
    assert lb.status_code == 200
    assert lb.json()["entries"][0]["student_name"] == "Etud Test"
    assert lb.json()["entries"][0]["percentage"] == 100.0


def test_teacher_ownership_enforced():
    t1 = client.post(
        "/api/auth/register",
        json={
            "full_name": "Prof 1",
            "email": "p1@test.dz",
            "password": "password123",
            "role": "teacher",
            "secret_code": "quizArena2026",
        },
    ).json()["access_token"]
    t2 = client.post(
        "/api/auth/register",
        json={
            "full_name": "Prof 2",
            "email": "p2@test.dz",
            "password": "password123",
            "role": "teacher",
            "secret_code": "quizArena2026",
        },
    ).json()["access_token"]

    quiz_id = client.post(
        "/api/quizzes",
        headers={"Authorization": f"Bearer {t1}"},
        json={"title": "Mon Quiz", "duration_minutes": 10},
    ).json()["id"]

    res = client.delete(
        f"/api/quizzes/{quiz_id}",
        headers={"Authorization": f"Bearer {t2}"},
    )
    assert res.status_code == 403
