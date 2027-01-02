# QuizArena

Plateforme d'évaluations chronométrées et de classements (Projet GL 2025/2026).

## Statut CI

![CI QuizArena](https://github.com/saraX07/Gl-/actions/workflows/ci.yml/badge.svg?branch=main)

## Équipe

| Membre | GitHub | Responsabilités principales |
| --- | --- | --- |
| **Sara Salhi** | `saraX07` | Architecture, base de données Supabase (7 tables), authentification JWT, email `@estin.dz` & code secret Enseignant |
| **Cyline Hamel** | `Celine0006` | Espace Enseignant (CRUD quiz, catégories, questions, barème, import CSV/JSON) |
| **Rania Hank** | `raniahank` | Espace Étudiant (passage chronométré, tirage aléatoire, correction, classement) & déploiement |

## Technologies utilisées

- **Frontend** : React + Vite (JavaScript), Context API, CSS
- **Backend** : Python + FastAPI, SQLAlchemy, Pydantic, PyJWT, bcrypt, Alembic
- **Base de données** : PostgreSQL (Supabase)
- **Qualité & Tests** : `pytest`, `ruff`, `black`, `ESLint`, `Prettier`, GitHub Actions

## Structure du projet

```text
QuizArena/
├── .github/
│   └── workflows/
│       └── ci.yml          # Pipeline GitHub Actions (ruff, black, pytest, eslint, prettier, build)
├── frontend/               # Code React + Vite uniquement
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── .prettierrc
│   ├── .env.example
│   └── src/
│       ├── pages/          # Pages (Auth, Enseignant, Étudiant, Classement)
│       ├── components/     # Composants réutilisables (Sidebar, ProtectedRoute, student/...)
│       ├── services/       # Services frontend
│       ├── styles/         # Feuilles CSS
│       ├── App.jsx
│       ├── AuthContext.jsx
│       ├── api.js          # Client REST vers FastAPI (VITE_API_URL)
│       └── main.jsx
├── backend/                # Code Python + FastAPI uniquement
│   ├── requirements.txt
│   ├── pyproject.toml      # Configuration black, ruff et pytest
│   ├── .env.example
│   ├── check_db.py         # Vérification en lecture seule de Supabase et des 7 tables
│   ├── seed.py             # Données de démonstration (base vide uniquement)
│   ├── alembic/            # Configuration et migrations Alembic
│   ├── app/
│   │   ├── main.py         # Point d'entrée FastAPI (/health, CORS, routes)
│   │   ├── database.py     # Connexion PostgreSQL Supabase (SQLAlchemy)
│   │   ├── security.py     # Hachage bcrypt, JWT et contrôle des rôles
│   │   ├── models/         # Modèles ORM (users, quizzes, questions, choices, attempts...)
│   │   ├── schemas/        # Schémas Pydantic
│   │   ├── services/       # Logique métier
│   │   └── routes/         # Endpoints REST (/api/auth, /api/quizzes, /api/attempts, /api/student)
│   └── tests/              # Tests unitaires et d'intégration pytest (18 tests)
├── docs/
│   ├── uml/                # Diagrammes UML (en cours de finalisation)
│   ├── ADR.md
│   ├── DEPLOYMENT.md
│   ├── SPRINT_1.md
│   └── SPRINT_2.md
├── .gitignore
└── README.md
```

## Liens du projet (à compléter lors du déploiement)

- **Dépôt GitHub** : https://github.com/saraX07/Gl-
- **Frontend** : _À compléter après déploiement (Vercel / Cloudflare Pages)_
- **API Backend** : _À compléter après déploiement (Render)_
- **Documentation API (`/docs`)** : _À compléter après déploiement_
- **Tableau Kanban (Trello public)** : https://trello.com/b/o0gReHfA/quizarena-backlog-des-deux-sprints-%F0%9F%8E%AF

## Règles d'accès & Comptes de démonstration

- **Étudiants** : inscription avec une adresse email se terminant par **`@estin.dz`**. Le champ *Code secret* est **optionnel** pour les étudiants.
- **Enseignants** : le champ **Code secret** est **obligatoire** à l'inscription et à la connexion (`TEACHER_SECRET_CODE=quizArena2026`).

Comptes de démonstration créés par `backend/seed.py` *(pour une base vide ; toute nouvelle inscription étudiante via le formulaire exige un email `@estin.dz`)* :

| Rôle | Email | Mot de passe | Code secret |
| --- | --- | --- | --- |
| **Enseignant** | `karim.haddad@univ.dz` | `Prof1234!` | `quizArena2026` |
| **Étudiant** | `sara.benali@univ.dz` | `Etud1234!` | _(optionnel)_ |

## Documentation

- [Rapport du Sprint 1](docs/SPRINT_1.md) · [Rapport du Sprint 2](docs/SPRINT_2.md)
- [Journal des Décisions d'Architecture (ADR)](docs/ADR.md)
- [Guide de Déploiement](docs/DEPLOYMENT.md)
- [Diagrammes UML (en cours)](docs/uml/)

## Installation locale

Les deux parties (**Backend** et **Frontend**) sont indépendantes et se lancent dans **deux terminaux séparés**.

### 1. Lancer le Backend (`backend/`)

```bash
cd backend
python -m venv .venv
# Windows PowerShell :
.venv\Scripts\Activate.ps1
# Linux / macOS :
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Dans `backend/.env`, renseigner :
- `DATABASE_URL` : l'URI PostgreSQL **Session pooler** de Supabase (ne jamais commiter `.env`).
- `JWT_SECRET_KEY` : une chaîne secrète longue.
- `TEACHER_SECRET_CODE` : `quizArena2026`.

> **Important** : si les 7 tables existent déjà dans Supabase, **ne pas** relancer `alembic upgrade head` ni `seed.py`. Utiliser `python check_db.py` pour vérifier la connexion en lecture seule.

```bash
uvicorn app.main:app --reload --port 8000
```

- API : `http://localhost:8000`
- Santé : `http://localhost:8000/health`
- Documentation interactive Swagger : `http://localhost:8000/docs`

### 2. Lancer le Frontend (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env
# Vérifier VITE_API_URL=http://localhost:8000 dans frontend/.env

npm run dev
```

- Application : `http://localhost:5173`

### 3. Tests et qualité du code

**Backend (`backend/`) :**

```bash
pytest -v
ruff check .
black --check .
```

**Frontend (`frontend/`) :**

```bash
npm run lint
npm run format:check
npm run build
```
