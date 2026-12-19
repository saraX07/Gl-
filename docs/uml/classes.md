# Diagramme de Classes — Modèle de Données (ORM SQLAlchemy)

```mermaid
classDiagram
    class User {
        +int id
        +string full_name
        +string email
        +string password_hash
        +string role
        +datetime created_at
    }

    class Quiz {
        +int id
        +int teacher_id
        +string title
        +string description
        +int duration_minutes
        +int network_grace_seconds
        +float points_correct
        +float points_wrong
        +int easy_count
        +int medium_count
        +int hard_count
        +bool is_published
        +datetime created_at
    }

    class Question {
        +int id
        +int quiz_id
        +string prompt
        +string difficulty
        +string explanation
        +datetime created_at
    }

    class Choice {
        +int id
        +int question_id
        +string label
        +bool is_correct
    }

    class Attempt {
        +int id
        +int quiz_id
        +int student_id
        +string status
        +datetime started_at
        +datetime expires_at
        +datetime submitted_at
        +float score
        +float max_score
        +int correct_count
        +int wrong_count
        +int blank_count
    }

    class AttemptQuestion {
        +int id
        +int attempt_id
        +int question_id
        +int display_order
    }

    class AttemptAnswer {
        +int id
        +int attempt_id
        +int question_id
        +int selected_choice_id
        +bool is_correct
        +float points_awarded
    }

    User "1" --> "0..*" Quiz : crée
    User "1" --> "0..*" Attempt : passe
    Quiz "1" *-- "0..*" Question : contient
    Quiz "1" --> "0..*" Attempt : reçoit
    Question "1" *-- "2..6" Choice : propose
    Attempt "1" *-- "1..*" AttemptQuestion : fige
    Attempt "1" *-- "0..*" AttemptAnswer : enregistre
```
