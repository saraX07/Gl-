import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("TEACHER_SECRET_CODE", "quizArena2026")
os.environ.setdefault("JWT_SECRET_KEY", "quizArena2026")

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.security import hash_password, verify_password  # noqa: E402

SQLALCHEMY_TEST_URL = "sqlite:///./test_auth.db"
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


def test_password_hashing():
    hashed = hash_password("secret123")
    assert hashed != "secret123"
    assert verify_password("secret123", hashed) is True
    assert verify_password("mauvais", hashed) is False


def test_register_login_and_me():
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Sara Prof",
            "email": "sara@univ.dz",
            "password": "password123",
            "role": "teacher",
            "secret_code": "quizArena2026",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["role"] == "teacher"
    token = data["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "sara@univ.dz"


def test_student_requires_estin_email():
    bad = client.post(
        "/api/auth/register",
        json={
            "full_name": "Ali Etudiant",
            "email": "ali@gmail.com",
            "password": "password123",
            "role": "student",
        },
    )
    assert bad.status_code == 422

    ok = client.post(
        "/api/auth/register",
        json={
            "full_name": "Ali Etudiant",
            "email": "ali@estin.dz",
            "password": "password123",
            "role": "student",
        },
    )
    assert ok.status_code == 201
    assert ok.json()["user"]["role"] == "student"

    # Connexion étudiant sans code secret autorisée et rôle reconnu comme "student"
    login_ok = client.post(
        "/api/auth/login",
        json={"email": "ali@estin.dz", "password": "password123"},
    )
    assert login_ok.status_code == 200
    login_data = login_ok.json()
    assert login_data["user"]["role"] == "student"
    assert login_data["user"]["email"] == "ali@estin.dz"
    assert login_data["access_token"]

    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {login_data['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["role"] == "student"
    assert me.json()["email"] == "ali@estin.dz"


def test_teacher_login_requires_secret_code():
    bad_reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Karim Prof",
            "email": "karim@univ.dz",
            "password": "password123",
            "role": "teacher",
        },
    )
    assert bad_reg.status_code == 403

    ok_reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Karim Prof",
            "email": "karim@univ.dz",
            "password": "password123",
            "role": "teacher",
            "secret_code": "quizArena2026",
        },
    )
    assert ok_reg.status_code == 201

    no_code = client.post(
        "/api/auth/login",
        json={"email": "karim@univ.dz", "password": "password123"},
    )
    assert no_code.status_code == 403

    wrong_code = client.post(
        "/api/auth/login",
        json={
            "email": "karim@univ.dz",
            "password": "password123",
            "secret_code": "mauvais",
        },
    )
    assert wrong_code.status_code == 403

    valid_code = client.post(
        "/api/auth/login",
        json={
            "email": "karim@univ.dz",
            "password": "password123",
            "secret_code": "quizArena2026",
        },
    )
    assert valid_code.status_code == 200


def test_duplicate_email_returns_409():
    payload = {
        "full_name": "Ali Etudiant",
        "email": "ali@estin.dz",
        "password": "password123",
        "role": "student",
    }
    assert client.post("/api/auth/register", json=payload).status_code == 201
    assert client.post("/api/auth/register", json=payload).status_code == 409


def test_me_without_token_returns_401():
    res = client.get("/api/auth/me")
    assert res.status_code == 401
