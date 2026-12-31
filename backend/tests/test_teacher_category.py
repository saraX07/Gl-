import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_URL = "sqlite:///./test_teacher_category.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_db():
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


def test_teacher_category_and_question_points_crud():
    t_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Prof Cat",
            "email": "prof.cat@test.dz",
            "password": "password123",
            "role": "teacher",
            "secret_code": "quizArena2026",
        },
    )
    assert t_res.status_code == 201
    headers = {"Authorization": f"Bearer {t_res.json()['access_token']}"}

    q1 = client.post(
        "/api/quizzes",
        headers=headers,
        json={
            "title": "Quiz Réseaux",
            "description": "OSI",
            "category": "Réseaux",
            "duration_minutes": 15,
            "points_correct": 2,
            "points_wrong": -0.5,
            "questions": [
                {
                    "prompt": "Combien de couches OSI ?",
                    "difficulty": "EASY",
                    "points": 3.5,
                    "explanation": "Le modèle OSI comporte 7 couches.",
                    "choices": [
                        {"label": "7", "is_correct": True},
                        {"label": "5", "is_correct": False},
                    ],
                },
                {
                    "prompt": "Port HTTPS ?",
                    "difficulty": "MEDIUM",
                    "points": 2.5,
                    "choices": [
                        {"label": "443", "is_correct": True},
                        {"label": "80", "is_correct": False},
                    ],
                },
            ],
        },
    )
    assert q1.status_code == 201
    data1 = q1.json()
    assert data1["category"] == "Réseaux"
    assert data1["total_points"] == 6.0
    assert sorted(q["points"] for q in data1["questions"]) == [2.5, 3.5]
    assert any(
        q["explanation"] == "Le modèle OSI comporte 7 couches."
        for q in data1["questions"]
    )

    q2 = client.post(
        "/api/quizzes",
        headers=headers,
        json={
            "title": "Quiz SQL",
            "description": "Joins",
            "category": "Bases de données",
            "duration_minutes": 20,
            "points_correct": 2,
            "points_wrong": 0,
            "questions": [],
        },
    )
    assert q2.status_code == 201
    assert q2.json()["category"] == "Bases de données"

    all_list = client.get("/api/quizzes/teacher", headers=headers)
    assert all_list.status_code == 200
    assert len(all_list.json()) == 2

    filtered = client.get(
        "/api/quizzes/teacher",
        params={"category": "Réseaux"},
        headers=headers,
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
    assert filtered.json()[0]["title"] == "Quiz Réseaux"

    # Update quiz in place preserving question UUIDs
    orig_q_id = data1["questions"][0]["id"]
    upd = client.put(
        f"/api/quizzes/{data1['id']}",
        headers=headers,
        json={
            "title": "Quiz Réseaux Avancé",
            "description": "OSI & TCP",
            "category": "Sécurité informatique",
            "duration_minutes": 25,
            "points_correct": 2,
            "points_wrong": 0.5,
            "questions": [
                {
                    "id": orig_q_id,
                    "prompt": "Combien de couches compte OSI ?",
                    "difficulty": "EASY",
                    "points": 4.0,
                    "explanation": "Mise à jour de l'explication.",
                    "choices": [
                        {"label": "7", "is_correct": True},
                        {"label": "4", "is_correct": False},
                    ],
                }
            ],
        },
    )
    assert upd.status_code == 200
    upd_data = upd.json()
    assert upd_data["category"] == "Sécurité informatique"
    assert upd_data["total_points"] == 4.0
    assert len(upd_data["questions"]) == 1
    assert upd_data["questions"][0]["id"] == orig_q_id
    assert upd_data["questions"][0]["points"] == 4.0
    assert upd_data["questions"][0]["explanation"] == "Mise à jour de l'explication."
