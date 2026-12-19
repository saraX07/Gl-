# Rapport de Sprint 2 — QuizArena

## Objectifs du Sprint 2
- Implémenter le passage chronométré côté étudiant (tirage aléatoire, timer, soumission auto).
- Implémenter la correction automatique côté serveur, les résultats détaillés et le classement.
- Finaliser les tests `pytest`, la pipeline GitHub Actions CI et le déploiement gratuit.

## Tâches accomplies par membre
- **Membre 1 (Chrono & Correction)** : Service `attempt_service.py`, contrôle `started_at + durée + marge réseau`, calcul du score pondéré.
- **Membre 2 (Tests & CI/CD)** : Tests unitaires et d'intégration `pytest`, script `seed.py`, pipeline `.github/workflows/ci.yml` et documentation (`ADR.md`, `DEPLOYMENT.md`).
- **Membre 3 (Frontend Étudiant & UX)** : Pages `TakeQuizPage`, `AttemptResultPage`, `StudentResultsPage`, `LeaderboardPage` et design responsive.

## Obstacles rencontrés
- Synchronisation du compte à rebours Frontend avec l'expiration réelle côté serveur en cas de rafraîchissement de page.

## Changement de Cap et Leçons Apprises
- Reprise automatique de la tentative `IN_PROGRESS` en renvoyant les mêmes `attempt_questions` figées, évitant ainsi qu'un étudiant puisse changer de questions en rechargeant la page.
- Importance d'exclure `is_correct` dès les schémas Pydantic (`ChoiceStudentOut`) pour garantir l'anti-triche.
