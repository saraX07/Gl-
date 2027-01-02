# Rapport du Sprint 2 — QuizArena

## 1. Informations générales

| Champ | Détail |
| --- | --- |
| **Projet** | QuizArena, plateforme de quiz chronométrés et de classements |
| **Période** | Semaine 2 (durée : 1 semaine) |
| **Équipe** | Sara Salhi (`saraX07`), Cyline Hamel (`Celine0006`), Rania Hank (`raniahank`) |
| **Objectif** | Renforcer la sécurité (code secret Enseignant et email `@estin.dz`), relier toutes les parties, automatiser les tests/CI et préparer la documentation et le déploiement. |

## 2. Progrès réalisés

- Sécurisation de l'inscription et de la connexion : **code secret Enseignant** (`quizArena2026`) et **email `@estin.dz`** obligatoire pour les étudiants.
- Liaison complète entre le Front-end React (`VITE_API_URL`), le Back-end FastAPI (CORS) et la base de données Supabase.
- Ajouts et améliorations : correction détaillée après soumission (bonnes/mauvaises réponses, pourcentage, explications), points par question, catégories, responsive design Enseignant.
- Exécution des **18 tests `pytest`** et mise au vert de la pipeline **GitHub Actions** (`ruff`, `black`, `pytest`, `ESLint`, `Prettier`, `vite build`).
- Importation CSV/JSON des questions, diagrammes UML et documentation en cours de finalisation.

## 3. Statistiques

| Tâches | Terminées | En cours | À faire |
| --- | --- | --- | --- |
| 8 | 4 | 3 | 1 |

| Membre | Tâches réalisées / en cours |
| --- | --- |
| **Sara Salhi** | Code secret Enseignant, restriction `@estin.dz`, liaison Front/Back/Supabase et tests d'authentification (`test_auth.py`) |
| **Cyline Hamel** | Ajouts/responsive Enseignant, tests (`test_teacher_category.py`) et finalisation de l'importation CSV/JSON (en cours) |
| **Rania Hank** | Ajouts et liaison de l'espace Étudiant (chronomètre, correction, classement), tests (`test_student_module.py`) ; déploiement (à faire) |

## 4. Réalisations

- Vérification du code secret Enseignant (`quizArena2026`) à l'inscription et à la connexion côté serveur (`403` si manquant ou incorrect).
- Validation de l'email `@estin.dz` pour les comptes étudiants côté client et serveur (`422` côté Pydantic).
- Correction automatique sécurisée avec page de correction détaillée (questions, bonne réponse en vert, réponse erronée en rouge, explication).
- Suite de **18/18 tests `pytest` réussis** sur une base SQLite isolée (sans toucher à Supabase) et pipeline **CI verte sur `main`**.

## 5. Obstacles et imprévus

- **Difficultés de liaison (linkage)** entre le front-end et le back-end (configuration CORS, adresse de l'API et format des données échangées entre les modules des trois membres).
- **Coordination Git et fusions de branches** : nécessité de bien harmoniser le travail de chaque membre avant de regrouper les parties sur la branche principale.
- **Problèmes lors des vérifications automatiques (CI)** : erreurs de formatage et de qualité de code qui bloquaient la validation sur GitHub Actions.
- **Gestion du chronomètre et de la sécurité** : s'assurer que le temps reste fiable même en cas de rafraîchissement et qu'aucune bonne réponse ne soit visible avant la fin du quiz.

## 6. Changement de cap et leçons apprises

- **Mieux harmoniser les échanges Front/Back** : définir des noms de champs et des réponses API clairs pour faciliter la liaison entre les parties de chaque membre.
- **Contrôler la qualité avant chaque push** : lancer les tests `pytest` et les outils de formatage/linting avant de pousser sur `main` afin de garder la CI verte.
- **Renforcer la sécurité côté serveur** : ne jamais faire confiance au client seul (vérification du chronomètre, du code secret Enseignant et de l'email `@estin.dz` côté back-end, et bonnes réponses masquées jusqu'à la soumission).
- **Reprise propre des tentatives en cours** : conserver les mêmes questions tirées pour éviter toute triche en rechargeant la page.

## 7. Résultats

Le MVP fonctionne en local de bout en bout avec Supabase, **18/18 tests `pytest` passent** et la **CI GitHub Actions est verte sur `main`**. Restent à finaliser : l'importation CSV/JSON (recette finale), les 6 diagrammes UML, la documentation/présentation (lien Kanban dans `README.md`), puis le déploiement en ligne gratuit (Render + Vercel).
