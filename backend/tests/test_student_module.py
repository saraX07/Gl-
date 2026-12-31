import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models.attempt import Attempt, AttemptAnswer, AttemptQuestion, AttemptStatus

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
    payload = {
        "full_name": full_name,
        "email": email,
        "password": "password123",
        "role": role,
    }
    if role == "teacher":
        payload["secret_code"] = "quizArena2026"
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["role"] == role
    return {"Authorization": f"Bearer {data['access_token']}"}


def _create_published_quiz(teacher_headers: dict[str, str]) -> str:
    q_res = client.post(
        "/api/quizzes",
        headers=teacher_headers,
        json={
            "title": "Réseaux OSI",
            "description": "Quiz test module étudiant",
            "duration_minutes": 15,
            "points_correct": 2.0,
            "points_wrong": -0.5,
            "questions": [
                {
                    "prompt": "Combien de couches OSI ?",
                    "difficulty": "EASY",
                    "explanation": "Le modèle OSI comporte 7 couches.",
                    "choices": [
                        {"label": "5", "is_correct": False},
                        {"label": "7", "is_correct": True},
                    ],
                },
                {
                    "prompt": "Quel protocole est orienté connexion ?",
                    "difficulty": "MEDIUM",
                    "choices": [
                        {"label": "TCP", "is_correct": True},
                        {"label": "UDP", "is_correct": False},
                    ],
                },
                {
                    "prompt": "Taille IPv6 ?",
                    "difficulty": "HARD",
                    "choices": [
                        {"label": "32 bits", "is_correct": False},
                        {"label": "128 bits", "is_correct": True},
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
    teacher_headers = _register("Dr Prof", "prof.s@univ.dz", "teacher")
    quiz_id = _create_published_quiz(teacher_headers)
    fake_id = str(uuid.uuid4())

    for method, path in [
        ("GET", "/api/student/dashboard"),
        ("GET", "/api/student/quizzes"),
        ("GET", f"/api/student/quizzes/{quiz_id}"),
        ("POST", f"/api/quizzes/{quiz_id}/start"),
        ("GET", f"/api/attempts/{fake_id}"),
        ("PUT", f"/api/attempts/{fake_id}/answers"),
    ]:
        unauth = client.request(method, path)
        assert unauth.status_code == 401, f"{method} {path} should return 401"

        teacher = client.request(
            method,
            path,
            headers=teacher_headers,
            json=(
                {"question_id": fake_id, "selected_choice_id": fake_id}
                if method == "PUT"
                else None
            ),
        )
        assert (
            teacher.status_code == 403
        ), f"{method} {path} should return 403 for teacher"


def test_full_student_workflow_uuid_signed_penalty_save_restore():
    teacher_headers = _register("Dr Karim Haddad", "karim.s@univ.dz", "teacher")
    _register("Sara Benali", "sara.s@estin.dz", "student")
    login_res = client.post(
        "/api/auth/login",
        json={"email": "sara.s@estin.dz", "password": "password123"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["role"] == "student"
    student1_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}
    student2_headers = _register("Anis Merabet", "anis.s@estin.dz", "student")

    quiz_id = _create_published_quiz(teacher_headers)

    # 1. Dashboard initial
    dash0 = client.get("/api/student/dashboard", headers=student1_headers)
    assert dash0.status_code == 200
    dash0_data = dash0.json()
    assert dash0_data["student_name"] == "Sara Benali"
    assert dash0_data["total_available_quizzes"] == 1
    assert dash0_data["completed_quizzes"] == 0
    assert dash0_data["in_progress_attempts"] == 0
    assert dash0_data["average_score"] is None

    # 2. Liste des quiz & instructions (aucune fuite de questions / bonnes réponses)
    quizzes = client.get("/api/student/quizzes", headers=student1_headers)
    assert quizzes.status_code == 200
    quiz_item = quizzes.json()[0]
    assert quiz_item["teacher_name"] == "Dr Karim Haddad"
    assert quiz_item["points_wrong"] == -0.5
    assert quiz_item["availability_status"] == "AVAILABLE"

    detail = client.get(f"/api/student/quizzes/{quiz_id}", headers=student1_headers)
    assert detail.status_code == 200
    assert "questions" not in detail.json()
    assert "is_correct" not in str(detail.json())

    # 3. Démarrer la tentative
    started = client.post(f"/api/quizzes/{quiz_id}/start", headers=student1_headers)
    assert started.status_code == 201
    start_data = started.json()
    attempt_id = start_data["attempt_id"]
    assert uuid.UUID(attempt_id)
    assert "is_correct" not in str(start_data)

    # Dashboard reflète la tentative en cours
    dash_prog = client.get("/api/student/dashboard", headers=student1_headers).json()
    assert dash_prog["in_progress_attempts"] == 1

    # Résultat masqué tant que non soumis
    premature = client.get(
        f"/api/attempts/{attempt_id}/result", headers=student1_headers
    )
    assert premature.status_code == 200
    assert premature.json()["results_available"] is False
    assert premature.json()["corrections"] == []

    # 4. Ownership inter-étudiants (403)
    other_get = client.get(f"/api/attempts/{attempt_id}", headers=student2_headers)
    assert other_get.status_code == 403
    q_osi = next(q for q in start_data["questions"] if "OSI" in q["prompt"])
    q_tcp = next(q for q in start_data["questions"] if "connexion" in q["prompt"])
    other_put = client.put(
        f"/api/attempts/{attempt_id}/answers",
        headers=student2_headers,
        json={"question_id": q_osi["id"], "selected_choice_id": None},
    )
    assert other_put.status_code == 403

    # 5. Sauvegarde + mise à jour (upsert via attempt_question_id sans doublon)
    osi_wrong = next(c for c in q_osi["choices"] if c["label"] == "5")
    osi_correct = next(c for c in q_osi["choices"] if c["label"] == "7")
    tcp_wrong = next(c for c in q_tcp["choices"] if c["label"] == "UDP")

    assert (
        client.put(
            f"/api/attempts/{attempt_id}/answers",
            headers=student1_headers,
            json={"question_id": q_osi["id"], "selected_choice_id": str(uuid.uuid4())},
        ).status_code
        == 400
    )

    assert (
        client.put(
            f"/api/attempts/{attempt_id}/answers",
            headers=student1_headers,
            json={"question_id": q_osi["id"], "selected_choice_id": osi_wrong["id"]},
        ).status_code
        == 200
    )
    # Mise à jour vers la bonne réponse
    assert (
        client.put(
            f"/api/attempts/{attempt_id}/answers",
            headers=student1_headers,
            json={"question_id": q_osi["id"], "selected_choice_id": osi_correct["id"]},
        ).status_code
        == 200
    )
    # Mauvaise réponse sur TCP (-0.5) ; IPv6 laissée sans réponse (0)
    assert (
        client.put(
            f"/api/attempts/{attempt_id}/answers",
            headers=student1_headers,
            json={"question_id": q_tcp["id"], "selected_choice_id": tcp_wrong["id"]},
        ).status_code
        == 200
    )

    # Vérifie absence de doublon AttemptAnswer
    db = TestingSessionLocal()
    try:
        rows = (
            db.query(AttemptAnswer)
            .join(
                AttemptQuestion, AttemptAnswer.attempt_question_id == AttemptQuestion.id
            )
            .filter(AttemptQuestion.attempt_id == uuid.UUID(attempt_id))
            .all()
        )
        assert len(rows) == 2
    finally:
        db.close()

    # 6. Restauration après rafraîchissement
    restored = client.get(f"/api/attempts/{attempt_id}", headers=student1_headers)
    assert restored.status_code == 200
    restored_data = restored.json()
    assert restored_data["status"] == AttemptStatus.IN_PROGRESS.value
    assert len(restored_data["saved_answers"]) == 2
    assert "is_correct" not in str(restored_data)

    # 7. Soumission : 1 bonne (+2.0) + 1 mauvaise (-0.5) + 1 vide (0.0) = 1.5 / 6.0
    submit = client.post(
        f"/api/attempts/{attempt_id}/submit",
        headers=student1_headers,
        json={"answers": []},
    )
    assert submit.status_code == 200
    sub_data = submit.json()
    assert sub_data["results_available"] is True
    assert sub_data["status"] == "completed"
    assert sub_data["score"] == 1.5
    assert sub_data["max_score"] == 6.0
    assert sub_data["correct_count"] == 1
    assert sub_data["wrong_count"] == 1
    assert sub_data["blank_count"] == 1
    assert sub_data["points_wrong"] == -0.5
    assert sub_data["points_unanswered"] == 0.0
    assert len(sub_data["corrections"]) == 3
    osi_corr = next(c for c in sub_data["corrections"] if "OSI" in c["prompt"])
    assert osi_corr["explanation"] == "Le modèle OSI comporte 7 couches."

    # Interdit de sauvegarder après soumission
    assert (
        client.put(
            f"/api/attempts/{attempt_id}/answers",
            headers=student1_headers,
            json={"question_id": q_osi["id"], "selected_choice_id": osi_wrong["id"]},
        ).status_code
        == 409
    )

    # 8. Classement (1.5 / 6.0 = 25.0%)
    lb = client.get(f"/api/quizzes/{quiz_id}/leaderboard", headers=student1_headers)
    assert lb.status_code == 200
    entry = lb.json()["entries"][0]
    assert entry["student_name"] == "Sara Benali"
    assert entry["percentage"] == 25.0


def test_save_answer_rejected_when_attempt_expired():
    teacher_headers = _register("Prof Exp", "prof.exp@univ.dz", "teacher")
    student_headers = _register("Etud Exp", "etud.exp@estin.dz", "student")
    quiz_id = _create_published_quiz(teacher_headers)

    started = client.post(f"/api/quizzes/{quiz_id}/start", headers=student_headers)
    start_data = started.json()
    attempt_id = start_data["attempt_id"]
    question_id = start_data["questions"][0]["id"]
    choice_id = start_data["questions"][0]["choices"][0]["id"]

    db = TestingSessionLocal()
    try:
        attempt = db.query(Attempt).filter(Attempt.id == uuid.UUID(attempt_id)).first()
        attempt.started_at = datetime.now(timezone.utc) - timedelta(minutes=30)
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
    assert fetched.json()["status"] == AttemptStatus.EXPIRED.value
    assert fetched.json()["questions"] == []


def test_scoring_uses_per_question_points_and_signed_penalty():
    teacher_headers = _register("Prof Points", "prof.pts@univ.dz", "teacher")
    student1_headers = _register("Student One", "s1.pts@estin.dz", "student")
    student2_headers = _register("Student Two", "s2.pts@estin.dz", "student")

    q_res = client.post(
        "/api/quizzes",
        headers=teacher_headers,
        json={
            "title": "Barème Mixte",
            "description": "Questions à points différents",
            "duration_minutes": 15,
            "points_correct": 2.0,
            "points_wrong": -0.5,
            "questions": [
                {
                    "prompt": "Q1 (3.5 pts)",
                    "difficulty": "EASY",
                    "points": 3.5,
                    "choices": [
                        {"label": "OK1", "is_correct": True},
                        {"label": "KO1", "is_correct": False},
                    ],
                },
                {
                    "prompt": "Q2 (2.5 pts)",
                    "difficulty": "MEDIUM",
                    "points": 2.5,
                    "choices": [
                        {"label": "OK2", "is_correct": True},
                        {"label": "KO2", "is_correct": False},
                    ],
                },
                {
                    "prompt": "Q3 (4.0 pts)",
                    "difficulty": "HARD",
                    "points": 4.0,
                    "choices": [
                        {"label": "OK3", "is_correct": True},
                        {"label": "KO3", "is_correct": False},
                    ],
                },
            ],
        },
    )
    assert q_res.status_code == 201
    quiz_data = q_res.json()
    quiz_id = quiz_data["id"]
    assert quiz_data["total_points"] == 10.0

    assert (
        client.patch(
            f"/api/quizzes/{quiz_id}/publish",
            headers=teacher_headers,
            json={"is_published": True},
        ).status_code
        == 200
    )

    # Étudiant 1 : Q1 bonne (+3.5), Q2 fausse (-0.5), Q3 sans réponse (0.0) => 3.0 / 10.0 (30.0%)
    s1_start = client.post(
        f"/api/quizzes/{quiz_id}/start", headers=student1_headers
    ).json()
    q1 = next(q for q in s1_start["questions"] if "Q1" in q["prompt"])
    q2 = next(q for q in s1_start["questions"] if "Q2" in q["prompt"])
    ok1 = next(c for c in q1["choices"] if c["label"] == "OK1")["id"]
    ko2 = next(c for c in q2["choices"] if c["label"] == "KO2")["id"]

    s1_sub = client.post(
        f"/api/attempts/{s1_start['attempt_id']}/submit",
        headers=student1_headers,
        json={
            "answers": [
                {"question_id": q1["id"], "selected_choice_id": ok1},
                {"question_id": q2["id"], "selected_choice_id": ko2},
            ]
        },
    )
    assert s1_sub.status_code == 200
    s1_res = s1_sub.json()
    assert s1_res["score"] == 3.0
    assert s1_res["max_score"] == quiz_data["total_points"] == 10.0
    assert s1_res["success_percentage"] == 30.0
    assert s1_res["correct_count"] == 1
    assert s1_res["wrong_count"] == 1
    assert s1_res["blank_count"] == 1
    corr_by_prompt = {c["prompt"]: c for c in s1_res["corrections"]}
    assert corr_by_prompt["Q1 (3.5 pts)"]["points_awarded"] == 3.5
    assert corr_by_prompt["Q2 (2.5 pts)"]["points_awarded"] == -0.5
    assert corr_by_prompt["Q3 (4.0 pts)"]["points_awarded"] == 0.0

    # Étudiant 2 : tout bon (3.5 + 2.5 + 4.0) => 10.0 / 10.0 (100.0%)
    s2_start = client.post(
        f"/api/quizzes/{quiz_id}/start", headers=student2_headers
    ).json()
    s2_answers = []
    for q in s2_start["questions"]:
        ok_choice = next(c for c in q["choices"] if c["label"].startswith("OK"))
        s2_answers.append(
            {"question_id": q["id"], "selected_choice_id": ok_choice["id"]}
        )

    s2_sub = client.post(
        f"/api/attempts/{s2_start['attempt_id']}/submit",
        headers=student2_headers,
        json={"answers": s2_answers},
    )
    assert s2_sub.status_code == 200
    s2_res = s2_sub.json()
    assert s2_res["score"] == 10.0
    assert s2_res["max_score"] == 10.0
    assert s2_res["success_percentage"] == 100.0

    # Historique étudiant 1
    my_attempts = client.get("/api/attempts/me", headers=student1_headers).json()
    assert my_attempts[0]["score"] == 3.0
    assert my_attempts[0]["max_score"] == 10.0
    assert my_attempts[0]["percentage"] == 30.0
    assert my_attempts[0]["rank"] == 2

    # Leaderboard : même barème et même classement
    lb = client.get(
        f"/api/quizzes/{quiz_id}/leaderboard", headers=student1_headers
    ).json()
    assert lb["entries"][0]["student_name"] == "Student Two"
    assert lb["entries"][0]["score"] == 10.0
    assert lb["entries"][0]["max_score"] == 10.0
    assert lb["entries"][0]["percentage"] == 100.0
    assert lb["entries"][1]["student_name"] == "Student One"
    assert lb["entries"][1]["score"] == 3.0
    assert lb["entries"][1]["max_score"] == 10.0
    assert lb["entries"][1]["percentage"] == 30.0
