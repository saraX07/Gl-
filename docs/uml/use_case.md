# Diagramme de Cas d'Utilisation — QuizArena

```mermaid
flowchart LR
    T(["Enseignant"])
    S(["Étudiant"])

    subgraph QuizArena["Périmètre MVP QuizArena"]
        UC1["S'inscrire / Se connecter (JWT)"]
        UC2["Créer, modifier, supprimer un quiz"]
        UC3["Configurer barème et tirage par difficulté"]
        UC4["Importer des questions (CSV / JSON / Open Trivia DB)"]
        UC5["Publier / Dépublier un quiz"]
        UC6["Consulter les quiz publiés"]
        UC7["Passer un quiz chronométré"]
        UC8["Consulter ses résultats détaillés"]
        UC9["Consulter le classement (Leaderboard)"]
    end

    T --> UC1
    T --> UC2
    T --> UC3
    T --> UC4
    T --> UC5
    T --> UC9

    S --> UC1
    S --> UC6
    S --> UC7
    S --> UC8
    S --> UC9
```
