# Rapport de Sprint 1 — QuizArena

## Objectifs du Sprint 1
- Initialiser le dépôt GitHub et séparer strictement `frontend/` et `backend/`.
- Concevoir le modèle de données et les 6 diagrammes UML.
- Mettre en place l'authentification JWT, les rôles (`TEACHER` / `STUDENT`) et la gestion des quiz (Enseignant).

## Tâches accomplies par membre
- **Membre 1 (Backend Core & Auth)** : Configuration SQLAlchemy/Alembic, modèle `User`, JWT, hachage `bcrypt`, routes `/api/auth/*`.
- **Membre 2 (Backend Quiz & Import)** : Modèles `Quiz`, `Question`, `Choice`, CRUD quiz, validation du tirage par difficulté et import CSV/JSON.
- **Membre 3 (Frontend Auth & Enseignant)** : Pages `LoginPage`, `RegisterPage`, `TeacherDashboardPage`, `QuizFormPage` et intégration `VITE_API_URL`.

## Obstacles rencontrés
- Gestion du *cold start* et de l'environnement Python local sur Windows.
- Validation stricte d'une unique bonne réponse par QCM lors de l'import CSV « sale ».

## Changement de Cap et Leçons Apprises
- Simplification de l'architecture (suppression de bibliothèques non nécessaires comme Zustand) au profit de React Context API et d'une structure claire `routes → services → models`.
- Mise en place d'un rapport d'importation détaillé ligne par ligne pour éviter de rejeter tout un fichier à cause d'une seule ligne invalide.
