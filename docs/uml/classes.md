# Diagramme de Classes — Modèle de Données (ORM SQLAlchemy)

```mermaid
classDiagram
    class User {
        +UUID id
        +string full_name
        +string email
        +string password_hash
        +string role
        +datetime created_at
    }

    class Quiz {
        +UUID id
        +UUID teacher_id
        +string title
        +string description
        +string category
        +int duration
        +int questions_count
        +int easy_count
        +int medium_count
        +int hard_count
        +numeric points_correct
        +numeric points_wrong
        +bool is_published
        +datetime created_at
    }

    class Question {
        +UUID id
        +UUID quiz_id
        +string question_text
        +string difficulty
        +numeric points
        +string explanation
        +datetime created_at
    }

    class Choice {
        +UUID id
        +UUID question_id
        +string choice_text
        +bool is_correct
    }

    class Attempt {
        +UUID id
        +UUID student_id
        +UUID quiz_id
        +datetime started_at
        +datetime submitted_at
        +numeric score
        +string status
        +datetime created_at
    }

    class AttemptQuestion {
        +UUID id
        +UUID attempt_id
        +UUID question_id
        +int question_order
    }

    class AttemptAnswer {
        +UUID id
        +UUID attempt_question_id
        +UUID choice_id
        +bool is_correct
        +numeric points_earned
        +datetime answered_at
    }

    User "1" --> "0..*" Quiz : crée
    User "1" --> "0..*" Attempt : passe
    Quiz "1" *-- "0..*" Question : contient
    Quiz "1" --> "0..*" Attempt : reçoit
    Question "1" *-- "2..6" Choice : propose
    Attempt "1" *-- "1..*" AttemptQuestion : fige
    AttemptQuestion "1" -- "0..1" AttemptAnswer : enregistre
    Choice "1" -- "0..*" AttemptAnswer : sélectionnée
```
