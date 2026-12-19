# Journal des Décisions d'Architecture (ADR) — QuizArena

## 1. Modélisation & Concurrence (Chronomètre serveur et tirage aléatoire)

- **Contexte** : Empêcher la triche côté client (modification du timer ou lecture des bonnes réponses dans la réponse réseau, ou rafraîchissement de page pour obtenir des questions plus faciles).
- **Alternatives envisagées** :
  1. Envoyer les questions + corrigés au client et calculer le score en JavaScript (non sécurisé).
  2. Stocker uniquement `started_at` sans figer les questions tirées.
- **Décision retenue** :
  - Séparer les schémas Pydantic : `ChoiceStudentOut` exclut strictement `is_correct`.
  - Enregistrer `started_at` et `expires_at` en UTC côté serveur, et figer l'ordre et la liste des questions tirées dans la table `attempt_questions`.
  - À la soumission, vérifier `now <= started_at + duration_minutes + network_grace_seconds` et interdire toute double soumission via le statut `AttemptStatus` (`IN_PROGRESS` → `SUBMITTED` / `EXPIRED`).

## 2. Intégration Externe & Performance

- **Contexte** : Importer des fichiers CSV/JSON potentiellement mal formés sans crasher sur le système de fichiers éphémère de Render, et intégrer Open Trivia DB avec tolérance aux pannes.
- **Décision retenue** :
  - Lecture et nettoyage des fichiers **100 % en mémoire** (`UploadFile.read()`) avec rapport détaillé des lignes rejetées (`ImportReportOut`).
  - Appels à `opentdb.com` via `httpx` avec **timeout court de 6 s**, décodage HTML et erreur HTTP `503` propre si l'API externe est indisponible.
  - Indexation SQL sur toutes les clés étrangères et colonnes filtrées (`email`, `role`, `teacher_id`, `is_published`, `quiz_id`, `difficulty`, `student_id`, `status`) et chargement anticipé via `selectinload` pour éviter le problème N+1.

## 3. Sécurité & Déploiement Gratuit

- **Contexte** : Respecter un hébergement 100 % gratuit (Vercel/Cloudflare Pages + Render + Supabase) avec gestion du *cold start* (~30 s d'inactivité sur Render).
- **Décision retenue** :
  - Authentification JWT stateless (`PyJWT`) + hachage `bcrypt`, contrôle d'accès RBAC (`TEACHER` / `STUDENT`) et vérification systématique d'ownership côté serveur.
  - CORS strict configuré via `CORS_ORIGINS`.
  - Route légère `GET /health` côté FastAPI et message d'attente côté Frontend si une requête dépasse 3 secondes.
