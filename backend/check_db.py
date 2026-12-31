"""Vérifie en lecture seule la connexion PostgreSQL (Supabase) et les 7 tables QuizArena.

Ce script ne crée, ne modifie et ne supprime aucune table ni aucune donnée.
"""

import sys

from sqlalchemy import inspect, text

from app.database import DATABASE_URL, Base, engine
from app.models.attempt import Attempt, AttemptAnswer, AttemptQuestion  # noqa: F401
from app.models.question import Choice, Question  # noqa: F401
from app.models.quiz import Quiz  # noqa: F401
from app.models.user import User  # noqa: F401

EXPECTED_TABLES = (
    "users",
    "quizzes",
    "questions",
    "choices",
    "attempts",
    "attempt_questions",
    "attempt_answers",
)


def main() -> int:
    if (
        "USER:PASSWORD@HOST" in DATABASE_URL
        or "[YOUR-DATABASE-PASSWORD]" in DATABASE_URL
    ):
        print(
            "[ERREUR] backend/.env contient encore le mot de passe d'exemple pour DATABASE_URL.\n"
            "Remplacez [YOUR-DATABASE-PASSWORD] (sans les crochets) par votre vrai mot de passe Supabase."
        )
        return 1

    if not DATABASE_URL.startswith("postgresql"):
        print(
            "[ATTENTION] DATABASE_URL ne pointe pas vers PostgreSQL : "
            f"{DATABASE_URL.split(':', 1)[0]}://"
        )

    print("1) Test de connexion PostgreSQL (SELECT 1)...")
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            version = conn.execute(text("SELECT version()")).scalar()
        print(f"   OK : connexion réussie.\n   Version : {version}\n")
    except Exception as exc:
        print(f"   [ERREUR] Connexion impossible : {exc}")
        return 1

    print("2) Comparaison en lecture seule des 7 tables avec les modèles SQLAlchemy...")
    inspector = inspect(engine)
    db_tables = set(inspector.get_table_names(schema="public"))

    has_issues = False
    for table_name in EXPECTED_TABLES:
        if table_name not in db_tables:
            print(
                f"   [MANQUANTE] Table '{table_name}' absente dans Supabase (public)."
            )
            has_issues = True
            continue

        db_cols = {
            col["name"]: col
            for col in inspector.get_columns(table_name, schema="public")
        }
        model_cols = {col.name: col for col in Base.metadata.tables[table_name].columns}

        missing = sorted(set(model_cols) - set(db_cols))
        extra = sorted(set(db_cols) - set(model_cols))

        if not missing and not extra:
            print(f"   [OK] '{table_name}' ({len(db_cols)} colonnes alignées)")
        else:
            has_issues = True
            print(f"   [ÉCART] '{table_name}' :")
            if missing:
                print(
                    f"      - Colonnes attendues par SQLAlchemy mais absentes en BDD : {missing}"
                )
            if extra:
                print(
                    f"      - Colonnes présentes en BDD mais non déclarées dans le modèle : {extra}"
                )

        for col_name in sorted(set(model_cols) & set(db_cols)):
            db_col = db_cols[col_name]
            model_col = model_cols[col_name]
            db_type = str(db_col["type"])
            model_type = str(model_col.type)
            if bool(db_col.get("nullable")) != bool(model_col.nullable):
                print(
                    f"      - Nullable différent sur '{col_name}' : "
                    f"BDD={db_col.get('nullable')} / Modèle={model_col.nullable}"
                )
            print(f"        · {col_name} : BDD={db_type} | Modèle={model_type}")

    if has_issues:
        print("\nDes écarts ont été détectés. Aucune modification n'a été effectuée.")
        return 2

    print(
        "\nTout est prêt : les 7 tables Supabase correspondent aux modèles SQLAlchemy."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
