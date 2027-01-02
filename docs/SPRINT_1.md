# Rapport du Sprint 1 — QuizArena

## 1. Informations générales

| Champ | Détail |
| --- | --- |
| **Projet** | QuizArena, plateforme de quiz chronométrés et de classements |
| **Période** | Semaine 1 (durée : 1 semaine) |
| **Équipe** | Sara Salhi (`saraX07`), Cyline Hamel (`Celine0006`), Rania Hank (`raniahank`) |
| **Objectif** | Choisir les technologies, créer la base de données Supabase et développer la première version (front-end et back-end) de chaque espace. |

## 2. Progrès réalisés

- Choix de la stack et séparation stricte du projet en deux dossiers indépendants : `frontend/` (React + Vite) et `backend/` (Python + FastAPI).
- Création des 7 tables sur **PostgreSQL (Supabase)** : `users`, `quizzes`, `questions`, `choices`, `attempts`, `attempt_questions` et `attempt_answers`.
- Connexion de FastAPI à Supabase via SQLAlchemy et préparation de l'environnement virtuel `.venv`.
- Développement de la base front-end et back-end des trois modules (Authentification, Espace Enseignant, Espace Étudiant).

## 3. Statistiques

| Tâches | Terminées | En cours | À faire |
| --- | --- | --- | --- |
| 5 | 5 | 0 | 0 |

| Membre | Tâches réalisées |
| --- | --- |
| **Sara Salhi** | Base de données Supabase (7 tables) ; front et back de l'authentification (inscription, connexion, déconnexion, rôles JWT) |
| **Cyline Hamel** | Front et back de l'espace Enseignant (gestion des quiz, catégories et questions QCM) |
| **Rania Hank** | Front et back de l'espace Étudiant (liste des quiz, passage chronométré, correction et classement) |

## 4. Réalisations

- Architecture claire et indépendante `frontend/` ↔ API REST ↔ `backend/`.
- Base de données Supabase opérationnelle avec les 7 tables.
- Pages et endpoints d'authentification (`LoginPage`, `RegisterPage`, `ProtectedRoute`, `/api/auth/*`).
- Pages et endpoints Enseignant (`TeacherOverviewPage`, `ManageQuizzesPage`, `CreateQuizPage`, `AddQuestionsPage`, `/api/quizzes/*`).
- Pages et endpoints Étudiant (`StudentDashboardPage`, `AvailableQuizzesPage`, `QuizInstructionsPage`, `TakeQuizPage`, `AttemptResultPage`, `StudentResultsPage`, `StudentLeaderboardPage`, `/api/attempts/*`, `/api/student/*`).

## 5. Obstacles et imprévus

- Difficultés de mise en place de l'environnement de travail sur les postes de l'équipe (installation de Python, des dépendances et configuration locale).
- Difficultés de connexion initiale à la base de données distante **Supabase** depuis le back-end.
- Différences entre les noms et types de colonnes créés dans Supabase et ceux attendus par le code back-end au départ.

## 6. Changement de cap et leçons apprises

- **Simplification de l'architecture** : garder une structure claire et facile à comprendre par les trois membres (`frontend/` et `backend/` séparés, React Context API sans bibliothèques inutiles).
- **Alignement du code sur la base existante** : adapter les modèles SQLAlchemy aux 7 tables déjà créées sur Supabase au lieu de les supprimer et les recréer.
- **Bonne gestion de la configuration** : ne jamais pousser les fichiers `.env` sur GitHub, et partager uniquement `.env.example` dans le dépôt.

## 7. Résultats

Les 5 tâches du Sprint 1 sont terminées : les trois modules (Authentification, Enseignant, Étudiant) disposent de leur front-end, de leur back-end et d'une base Supabase fonctionnelle.
