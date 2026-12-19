# QuizArena

Plateforme d'évaluations chronométrées et de classements (Projet GL 2025/2026).

## Équipe

- Membre 1 : _À compléter_
- Membre 2 : _À compléter_
- Membre 3 : _À compléter_

## Technologies utilisées

- **Frontend** : React + Vite (JavaScript)
- **Backend** : Python + FastAPI
- **Base de données** : PostgreSQL (Supabase)

## Structure du projet

```text
QuizArena/
├── .github/
│   └── workflows/
│       └── ci.yml          # Configuration GitHub Actions (CI)
├── frontend/               # Code React + Vite uniquement
│   ├── index.html          # Page HTML principale
│   ├── package.json        # Dépendances et scripts frontend
│   ├── vite.config.js      # Configuration Vite
│   ├── .env.example        # Exemple de variables d'environnement frontend
│   └── src/
│       ├── pages/          # Pages de l'application
│       ├── components/     # Composants React réutilisables
│       ├── App.jsx         # Composant principal
│       ├── main.jsx        # Point d'entrée React
│       ├── api.js          # Configuration de communication REST avec le backend
│       └── index.css       # Styles CSS globaux
├── backend/                # Code Python + FastAPI uniquement
│   ├── requirements.txt    # Dépendances Python
│   ├── .env.example        # Exemple de variables d'environnement backend
│   └── app/
│       ├── __init__.py     # Indique que app est un package Python
│       ├── main.py         # Point d'entrée FastAPI
│       └── database.py     # Emplacement de la connexion PostgreSQL (Supabase)
├── docs/
│   └── uml/                # Documentation technique et diagrammes UML
├── .gitignore              # Fichiers et dossiers ignorés par Git
└── README.md               # Documentation générale du projet
```

## Liens du projet (à compléter lors du déploiement)

- **Frontend** : _À compléter_
- **API Backend** : _À compléter_
- **Documentation API (`/docs`)** : _À compléter_
- **Tableau Kanban** : _À compléter_

## Statut CI

_Badge GitHub Actions à ajouter après la mise en ligne du dépôt._

## Comptes de démonstration (créés par `backend/seed.py`)

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| **Enseignant** | `karim.haddad@univ.dz` | `Prof1234!` |
| **Étudiant** | `sara.benali@univ.dz` | `Etud1234!` |

## Documentation & UML

- [Diagrammes UML (6 diagrammes Mermaid)](docs/uml/)
- [Journal des Décisions d'Architecture (ADR)](docs/ADR.md)
- [Guide de Déploiement](docs/DEPLOYMENT.md)
- [Rapport Sprint 1](docs/SPRINT_1.md) · [Rapport Sprint 2](docs/SPRINT_2.md)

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
# Renseigner DATABASE_URL (Supabase) et JWT_SECRET_KEY dans backend/.env

alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

- API disponible sur : `http://localhost:8000`
- Vérification santé : `http://localhost:8000/health`
- Documentation interactive Swagger : `http://localhost:8000/docs`

### 2. Lancer le Frontend (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env
# Vérifier VITE_API_URL=http://localhost:8000 dans frontend/.env

npm run dev
```

- Application disponible sur : `http://localhost:5173`

### 3. Tester les tests Backend (`pytest`)

```bash
cd backend
pytest
```
