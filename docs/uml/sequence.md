# Diagramme de Séquence — Démarrage et Soumission Chronométrée

```mermaid
sequenceDiagram
    actor Etudiant
    participant FE as Frontend (React)
    participant API as Backend (FastAPI)
    participant DB as PostgreSQL (Supabase)

    Etudiant->>FE: Clique sur "Commencer"
    FE->>API: POST /api/attempts/start/{quiz_id} (JWT)
    API->>DB: Vérifie quiz publié + tirage aléatoire par difficulté
    DB-->>API: Questions sélectionnées (figées dans attempt_questions)
    API-->>FE: 201 StartAttemptOut (started_at, expires_at, questions SANS is_correct)
    FE-->>Etudiant: Affiche questions + compte à rebours

    Etudiant->>FE: Sélectionne ses réponses et soumet (ou fin du timer)
    FE->>API: POST /api/attempts/{attempt_id}/submit (answers, JWT)
    API->>DB: Charge Attempt + Quiz + Questions + Choices

    alt now > started_at + duration_minutes + network_grace_seconds
        API->>DB: Met status = EXPIRED
        API-->>FE: 409 Conflict (Temps dépassé)
        FE-->>Etudiant: Affiche message d'expiration
    else Soumission dans les délais
        API->>API: Calcule score pondéré côté serveur
        API->>DB: Enregistre AttemptAnswer + Attempt (SUBMITTED)
        API-->>FE: 200 AttemptResultOut (score, détail barème, rang)
        FE-->>Etudiant: Affiche la page Résultats
    end
```
