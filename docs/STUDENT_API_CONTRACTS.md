# Contrats API attendus — Module Étudiant (QuizArena)

Ce document décrit les endpoints cibles du Module Étudiant tels que consommés par `frontend/src/services/studentApi.js`, ainsi que les écarts constatés avec le backend existant (à aligner en Phase 2 / Phase 3).

| Action | Endpoint cible (spécification) | Endpoint backend actuel | Statut |
| --- | --- | --- | --- |
| Tableau de bord étudiant | `GET /api/student/dashboard` | Composé de `GET /api/quizzes/available` + `GET /api/attempts/me` | À ajouter en Phase 2 |
| Quiz disponibles | `GET /api/student/quizzes` | `GET /api/quizzes/available` | À ajouter / aliaser en Phase 2 |
| Détail & instructions d'un quiz | `GET /api/student/quizzes/{quiz_id}` | Absent (seul `/api/quizzes/teacher/{quiz_id}` existe) | À ajouter en Phase 2 |
| Démarrer une tentative | `POST /api/quizzes/{quiz_id}/start` | `POST /api/attempts/start/{quiz_id}` | À ajouter / aliaser en Phase 2 |
| Récupérer une tentative en cours | `GET /api/attempts/{attempt_id}` | Absent (reprise uniquement via `start`) | À ajouter en Phase 2 |
| Sauvegarder les réponses | `PUT /api/attempts/{attempt_id}/answers` | Absent | À ajouter en Phase 2 |
| Soumettre une tentative | `POST /api/attempts/{attempt_id}/submit` | `POST /api/attempts/{attempt_id}/submit` | Existant |
| Résultat détaillé | `GET /api/attempts/{attempt_id}/result` | `GET /api/attempts/{attempt_id}/result` | Existant |
| Classement d'un quiz | `GET /api/quizzes/{quiz_id}/leaderboard` | `GET /api/quizzes/{quiz_id}/leaderboard` | Existant |

## Sécurité attendue (côté backend)

1. Authentification JWT obligatoire via `Authorization: Bearer <token>`.
2. Routes `/api/student/*` et `/api/attempts/{id}/answers`, `/submit` réservées au rôle `STUDENT`.
3. `GET /api/attempts/{attempt_id}` vérifie que `attempt.student_id == current_user.id` (sinon `403 Forbidden`).
4. Aucune clé de bonne réponse (`is_correct`, `explanation`) n'est renvoyée tant que `attempt.status != "SUBMITTED"`.
5. `expires_at` est calculé côté serveur ; le frontend n'affiche que le décompte restant et ne calcule jamais le score.
6. Les résultats et corrections ne sont retournés que lorsque le backend confirme `status === "SUBMITTED"`.

## Formats JSON attendus (Phase 1 Mock / Phase 2 Alignement)

### `GET /api/student/dashboard`
```json
{
  "student_name": "Sara Benali",
  "total_available_quizzes": 2,
  "completed_quizzes": 2,
  "average_score": 85.0,
  "recent_attempts": [
    {
      "attempt_id": 1,
      "quiz_id": 1,
      "quiz_title": "Réseaux : Modèle OSI et TCP/IP",
      "status": "SUBMITTED",
      "score": 8,
      "max_score": 10,
      "percentage": 80,
      "rank": 3,
      "total_participants": 24,
      "submitted_at": "2026-12-18T14:25:00Z"
    }
  ],
  "available_quizzes": []
}
```

### `GET /api/student/quizzes/{quiz_id}`
```json
{
  "id": 1,
  "title": "Réseaux : Modèle OSI et TCP/IP",
  "description": "...",
  "teacher_name": "Dr Karim Haddad",
  "duration_minutes": 15,
  "drawn_questions_count": 5,
  "points_correct": 2,
  "points_wrong": 0.5,
  "points_unanswered": 0,
  "availability_status": "AVAILABLE",
  "is_published": true,
  "active_attempt_id": null,
  "instructions": ["..."]
}
```

### `GET /api/attempts/{attempt_id}`
```json
{
  "attempt_id": 101,
  "quiz_id": 1,
  "quiz_title": "Réseaux : Modèle OSI et TCP/IP",
  "status": "IN_PROGRESS",
  "duration_minutes": 15,
  "started_at": "2026-12-19T16:00:00Z",
  "expires_at": "2026-12-19T16:15:00Z",
  "remaining_seconds": 900,
  "saved_answers": [{ "question_id": 101, "selected_choice_id": 2 }],
  "questions": [
    {
      "id": 101,
      "prompt": "...",
      "difficulty": "EASY",
      "choices": [{ "id": 1, "label": "..." }]
    }
  ]
}
```

### `PUT /api/attempts/{attempt_id}/answers`
Requête :
```json
{
  "question_id": 101,
  "selected_choice_id": 2
}
```
Réponse :
```json
{
  "attempt_id": 101,
  "question_id": 101,
  "selected_choice_id": 2,
  "saved": true
}
```
