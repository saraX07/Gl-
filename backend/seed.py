"""Script de peuplement initial (seeding) pour QuizArena."""

from datetime import datetime, timedelta, timezone

from app.database import Base, SessionLocal, engine
from app.models.attempt import Attempt, AttemptStatus
from app.models.question import Choice, DifficultyLevel, Question
from app.models.quiz import Quiz
from app.models.user import User, UserRole
from app.security import hash_password


def run_seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        if db.query(User).count() > 0:
            print("La base contient déjà des données. Seeding ignoré.")
            return

        teacher = User(
            full_name="Dr Karim Haddad",
            email="karim.haddad@univ.dz",
            password_hash=hash_password("Prof1234!"),
            role=UserRole.TEACHER.value,
        )
        sara = User(
            full_name="Sara Benali",
            email="sara.benali@univ.dz",
            password_hash=hash_password("Etud1234!"),
            role=UserRole.STUDENT.value,
        )
        yasmine = User(
            full_name="Yasmine Boudiaf",
            email="yasmine.boudiaf@univ.dz",
            password_hash=hash_password("Etud1234!"),
            role=UserRole.STUDENT.value,
        )
        nassim = User(
            full_name="Nassim Cherif",
            email="nassim.cherif@univ.dz",
            password_hash=hash_password("Etud1234!"),
            role=UserRole.STUDENT.value,
        )
        db.add_all([teacher, sara, yasmine, nassim])
        db.flush()

        quiz = Quiz(
            teacher_id=teacher.id,
            title="Réseaux : OSI et TCP/IP",
            description=(
                "Évaluation de mi-parcours sur les couches du modèle OSI et la "
                "suite TCP/IP. Une seule réponse correcte par question."
            ),
            duration_minutes=15,
            network_grace_seconds=15,
            points_correct=2.0,
            points_wrong=0.5,
            easy_count=2,
            medium_count=2,
            hard_count=1,
            is_published=True,
        )

        questions_spec = [
            (
                "Combien de couches compte le modèle OSI ?",
                DifficultyLevel.EASY,
                [("5", False), ("7", True), ("4", False), ("6", False)],
                "Le modèle OSI comprend 7 couches : Physique, Liaison, Réseau, Transport, Session, Présentation et Application.",
            ),
            (
                "Quel protocole est utilisé pour attribuer automatiquement une adresse IP ?",
                DifficultyLevel.EASY,
                [("DHCP", True), ("DNS", False), ("FTP", False), ("SSH", False)],
                "DHCP (Dynamic Host Configuration Protocol) attribue automatiquement une adresse IP et les paramètres réseau.",
            ),
            (
                "Quel équipement fonctionne principalement au niveau de la couche 2 (Liaison) ?",
                DifficultyLevel.EASY,
                [
                    ("Switch", True),
                    ("Routeur", False),
                    ("Passerelle", False),
                    ("Pare-feu applicatif", False),
                ],
                "Le switch (commutateur) commute les trames à partir des adresses MAC en couche 2.",
            ),
            (
                "Quel protocole assure un transport fiable avec contrôle de congestion ?",
                DifficultyLevel.MEDIUM,
                [("UDP", False), ("ICMP", False), ("TCP", True), ("ARP", False)],
                "TCP garantit la livraison ordonnée et sans perte des segments avec accusés de réception et contrôle de congestion.",
            ),
            (
                "Quel port TCP est utilisé par défaut pour HTTPS ?",
                DifficultyLevel.MEDIUM,
                [("80", False), ("443", True), ("22", False), ("53", False)],
                "HTTPS utilise le port 443 par défaut (HTTP sécurisé par TLS), tandis que HTTP utilise le port 80.",
            ),
            (
                "Quel protocole traduit un nom de domaine en adresse IP ?",
                DifficultyLevel.MEDIUM,
                [("ARP", False), ("ICMP", False), ("DNS", True), ("SMTP", False)],
                "DNS (Domain Name System) résout les noms de domaine en adresses IP.",
            ),
            (
                "Quelle est la taille d'une adresse IPv6 ?",
                DifficultyLevel.HARD,
                [
                    ("32 bits", False),
                    ("64 bits", False),
                    ("256 bits", False),
                    ("128 bits", True),
                ],
                "Une adresse IPv6 est codée sur 128 bits (16 octets), contre 32 bits pour IPv4.",
            ),
            (
                "Dans TCP, quel drapeau initie l'établissement d'une connexion (3-way handshake) ?",
                DifficultyLevel.HARD,
                [("FIN", False), ("SYN", True), ("RST", False), ("PSH", False)],
                "L'étape 1 du 3-way handshake TCP envoie un segment avec le drapeau SYN (Synchronize).",
            ),
        ]

        for prompt, diff, choices_list, explanation in questions_spec:
            q = Question(prompt=prompt, difficulty=diff.value, explanation=explanation)
            for label, is_ok in choices_list:
                q.choices.append(Choice(label=label, is_correct=is_ok))
            quiz.questions.append(q)

        draft_quiz = Quiz(
            teacher_id=teacher.id,
            title="Structures de données : graphes",
            description="Quiz brouillon sur les parcours BFS et DFS.",
            duration_minutes=20,
            network_grace_seconds=15,
            points_correct=2.0,
            points_wrong=0.5,
            easy_count=0,
            medium_count=0,
            hard_count=0,
            is_published=False,
        )

        db.add_all([quiz, draft_quiz])
        db.flush()

        now = datetime.now(timezone.utc)
        demo_attempts = [
            (yasmine.id, 9.5, 10.0, 5, 1, 0, 540),
            (nassim.id, 8.0, 10.0, 4, 0, 1, 610),
            (sara.id, 7.5, 10.0, 4, 1, 0, 702),
        ]
        for stud_id, score, max_s, ok, ko, blank, secs in demo_attempts:
            start = now - timedelta(hours=2)
            db.add(
                Attempt(
                    quiz_id=quiz.id,
                    student_id=stud_id,
                    status=AttemptStatus.SUBMITTED.value,
                    started_at=start,
                    expires_at=start + timedelta(minutes=15),
                    submitted_at=start + timedelta(seconds=secs),
                    score=score,
                    max_score=max_s,
                    correct_count=ok,
                    wrong_count=ko,
                    blank_count=blank,
                )
            )

        db.commit()
        print("Seeding QuizArena terminé avec succès !")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
