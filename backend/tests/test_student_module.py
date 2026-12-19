from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models.attempt import Attempt, AttemptAnswer

SQLALCHEMY_TEST_URL = "sqlite:///./test_student_module.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_student_test_db():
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


def _register(full_name: str, email: str, role: str) -> dict[str, str]:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": "password123",
            "role": role,
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _create_published_quiz(teacher_headers: dict[str, str]) -> int:
    q_res = client.post(
        "/api/quizzes",
        headers=teacher_headers,
        json={
            "title": "Réseaux OSI",
            "description": "Quiz test module étudiant",
            "duration_minutes": 15,
            "network_grace_seconds": 15,
            "points_correct": 2.0,
            "points_wrong": 0.5,
            "easy_count": 1,
            "medium_count": 1,
            "hard_count": 0,
            "questions": [
                {
                    "prompt": "Combien de couches OSI ?",
                    "difficulty": "EASY",
                    "explanation": "Il y a 7 couches OSI.",
                    "choices": [
                        {"label": "5", "is_correct": False},
                        {"label": "7", "is_correct": True},
                    ],
                },
                {
                    "prompt": "Quel protocole est orienté connexion ?",
                    "difficulty": "MEDIUM",
                    "explanation": "TCP est fiable et orienté connexion.",
                    "choices": [
                        {"label": "TCP", "is_correct": True},
                        {"label": "UDP", "is_correct": False},
                    ],
                },
            ],
        },
    )
    assert q_res.status_code == 201
    quiz_id = q_res.json()["id"]

    pub = client.patch(
        f"/api/quizzes/{quiz_id}/publish",
        headers=teacher_headers,
        json={"is_published": True},
    )
    assert pub.status_code == 200
    return quiz_id


def test_student_endpoints_require_auth_and_student_role():
    teacher_headers = _register("Dr Prof", "prof.s@univ.dz", "TEACHER")
    quiz_id = _create_published_quiz(teacher_headers)

    for method, path in [
        ("GET", "/api/student/dashboard"),
        ("GET", "/api/student/quizzes"),
        ("GET", f"/api/student/quizzes/{quiz_id}"),
        ("POST", f"/api/quizzes/{quiz_id}/start"),
        ("GET", "/api/attempts/1"),
        ("PUT", "/api/attempts/1/answers"),
    ]:
        unauth = client.request(method, path)
        assert unauth.status_code == 401, f"{method} {path} should return 401"

        teacher = client.request(
            method,
            path,
            headers=teacher_headers,
            json={"question_id": 1, "selected_choice_id": 1} if method == "PUT" else None,
        )
        assert teacher.status_code == 403, f"{method} {path} should return 403 for TEACHER"


def test_full_student_workflow_save_restore_submit_and_ownership():
    teacher_headers = _register("Dr Karim Haddad", "karim.s@univ.dz", "TEACHER")
    student1_headers = _register("Sara Benali", "sara.s@univ.dz", "STUDENT")
    student2_headers = _register("Anis Merabet", "anis.s@univ.dz", "STUDENT")

    quiz_id = _create_published_quiz(teacher_headers)

    # 1. Dashboard initial
    dash0 = client.get("/api/student/dashboard", headers=student1_headers)
    assert dash0.status_code == 200
    dash0_data = dash0.json()
    assert dash0_data["student_name"] == "Sara Benali"
    assert dash0_data["total_available_quizzes"] == 1
    assert dash0_data["completed_quizzes"] == 0
    assert dash0_data["average_score"] is None

    # 2. Liste des quiz & page instructions (sans fuite des questions/corrigés)
    quizzes = client.get("/api/student/quizzes", headers=student1_headers)
    assert quizzes.status_code == 200
    quiz_item = quizzes.json()[0]
    assert quiz_item["teacher_name"] == "Dr Karim Haddad"
    assert quiz_item["availability_status"] == "AVAILABLE"
    assert quiz_item["points_unanswered"] == 0.0

    detail = client.get(f"/api/student/quizzes/{quiz_id}", headers=student1_headers)
    assert detail.status_code == 200
    detail_data = detail.json()
    assert len(detail_data["instructions"]) > 0
    assert "questions" not in detail_data
    assert "is_correct" not in str(detail_data)

    # 3. Démarrer la tentative via l'alias contractuel
    started = client.post(f"/api/quizzes/{quiz_id}/start", headers=student1_headers)
    assert started.status_code == 201
    start_data = started.json()
    attempt_id = start_data["attempt_id"]
    assert "is_correct" not in str(start_data)
    assert "explanation" not in str(start_data)

    # Vérifie que le statut du quiz passe à IN_PROGRESS
    quizzes_in_progress = client.get("/api/student/quizzes", headers=student1_headers)
    assert quizzes_in_progress.json()[0]["availability_status"] == "IN_PROGRESS"
    assert quizzes_in_progress.json()[0]["active_attempt_id"] == attempt_id

    # Vérifie qu'aucune correction n'est disponible avant soumission
    premature_result = client.get(
        f"/api/attempts/{attempt_id}/result", headers=student1_headers
    )
    assert premature_result.status_code == 200
    assert premature_result.json()["results_available"] is False
    assert premature_result.json()["corrections"] == []

    # 4. Vérifie la protection d'accès inter-étudiants (403)
    other_get = client.get(f"/api/attempts/{attempt_id}", headers=student2_headers)
    assert other_get.status_code == 403
    other_put = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student2_headers,
        json={"question_id": start_data["questions"][0]["id"], "selected_choice_id": None},
    )
    assert other_put.status_code == 403

    # 5. Sauvegarde puis mise à jour (upsert sans doublon) d'une réponse
    q_osi = next(q for q in start_data["questions"] if "OSI" in q["prompt"])
    wrong_choice = next(c for c in q_osi["choices"] if c["label"] == "5")
    correct_choice = next(c for c in q_osi["choices"] if c["label"] == "7")

    bad_save = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student1_headers,
        json={"question_id": q_osi["id"], "selected_choice_id": 999999},
    )
    assert bad_save.status_code == 400

    save1 = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student1_headers,
        json={"question_id": q_osi["id"], "selected_choice_id": wrong_choice["id"]},
    )
    assert save1.status_code == 200
    assert save1.json()["saved"] is True

    save2 = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student1_headers,
        json={"question_id": q_osi["id"], "selected_choice_id": correct_choice["id"]},
    )
    assert save2.status_code == 200
    assert save2.json()["selected_choice_id"] == correct_choice["id"]

    # Vérifie l'absence de doublon AttemptAnswer
    db = TestingSessionLocal()
    try:
        saved_rows = (
            db.query(AttemptAnswer)
            .filter(AttemptAnswer.attempt_id == attempt_id)
            .all()
        )
        assert len(saved_rows) == 1
        assert saved_rows[0].selected_choice_id == correct_choice["id"]
    finally:
        db.close()

    # 6. Restauration après rafraîchissement via GET /api/attempts/{attempt_id}
    restored = client.get(f"/api/attempts/{attempt_id}", headers=student1_headers)
    assert restored.status_code == 200
    restored_data = restored.json()
    assert restored_data["status"] == "IN_PROGRESS"
    assert restored_data["saved_answers"] == [
        {"question_id": q_osi["id"], "selected_choice_id": correct_choice["id"]}
    ]
    assert "is_correct" not in str(restored_data)
    assert "explanation" not in str(restored_data)

    # 7. Soumission en s'appuyant uniquement sur les réponses sauvegardées en base
    # (1 bonne réponse = +2, 1 sans réponse = 0 -> score 2 / 4 = 50.0%)
    submit = client.post(
        f"/api/attempts/{attempt_id}/submit",
        headers=student1_headers,
        json={"answers": []},
    )
    assert submit.status_code == 200
    sub_data = submit.json()
    assert sub_data["results_available"] is True
    assert sub_data["score"] == 2.0
    assert sub_data["max_score"] == 4.0
    assert sub_data["correct_count"] == 1
    assert sub_data["wrong_count"] == 0
    assert sub_data["blank_count"] == 1
    assert sub_data["points_unanswered"] == 0.0
    assert len(sub_data["corrections"]) == 2

    # Interdit de modifier une réponse après soumission
    late_save = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student1_headers,
        json={"question_id": q_osi["id"], "selected_choice_id": wrong_choice["id"]},
    )
    assert late_save.status_code == 409

    # 8. Leaderboard avec pourcentage
    lb = client.get(f"/api/quizzes/{quiz_id}/leaderboard", headers=student1_headers)
    assert lb.status_code == 200
    entry = lb.json()["entries"][0]
    assert entry["student_name"] == "Sara Benali"
    assert entry["percentage"] == 50.0

    # 9. Dashboard mis à jour après soumission
    dash1 = client.get("/api/student/dashboard", headers=student1_headers)
    assert dash1.status_code == 200
    dash1_data = dash1.json()
    assert dash1_data["completed_quizzes"] == 1
    assert dash1_data["average_score"] == 50.0
    assert dash1_data["recent_attempts"][0]["percentage"] == 50.0


def test_save_answer_rejected_when_attempt_expired():
    teacher_headers = _register("Prof Exp", "prof.exp@univ.dz", "TEACHER")
    student_headers = _register("Etud Exp", "etud.exp@univ.dz", "STUDENT")
    quiz_id = _create_published_quiz(teacher_headers)

    started = client.post(f"/api/quizzes/{quiz_id}/start", headers=student_headers)
    start_data = started.json()
    attempt_id = start_data["attempt_id"]
    question_id = start_data["questions"][0]["id"]
    choice_id = start_data["questions"][0]["choices"][0]["id"]

    # Force expiration côté base de données
    db = TestingSessionLocal()
    try:
        attempt = db.query(Attempt).filter(Attempt.id == attempt_id).first()
        attempt.started_at = datetime.now(timezone.utc) - timedelta(minutes=30)
        attempt.expires_at = datetime.now(timezone.utc) - timedelta(minutes=15)
        db.commit()
    finally:
        db.close()

    res = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student_headers,
        json={"question_id": question_id, "selected_choice_id": choice_id},
    )
    assert res.status_code == 409

    fetched = client.get(f"/api/attempts/{attempt_id}", headers=student_headers)
    assert fetched.status_code == 200
    assert fetched.json()["status"] == "EXPIRED"
    assert fetched.json()["questions"] == []
