# Diagramme d'Activité — Nettoyage et Validation d'Import CSV/JSON

```mermaid
flowchart TD
    A(["Début : Fichier CSV/JSON reçu en mémoire"]) --> B{"Format .csv ou .json ?"}
    B -- Non --> C["Erreur 400 : Format non supporté"]
    B -- Oui --> D["Normaliser encodage (UTF-8 / Latin-1) et en-têtes"]
    D --> E["Lire ligne / élément suivant"]
    E --> F{"Ligne vide ?"}
    F -- Oui --> E
    F -- Non --> G["Trim espaces sur énoncé, difficulté, choix"]
    G --> H{"Énoncé >= 3 caractères ?"}
    H -- Non --> R1["Rejeter ligne + noter raison"]
    H -- Oui --> I{"Difficulté valide (facile/moyen/difficile) ?"}
    I -- Non --> R1
    I -- Oui --> J{"Au moins 2 propositions et 1 bonne réponse ?"}
    J -- Non --> R1
    J -- Oui --> K["Ajouter Question valide à la liste"]
    R1 --> L{"Reste des lignes ?"}
    K --> L
    L -- Oui --> E
    L -- Non --> M["Persister les questions valides en base"]
    M --> N(["Retourner ImportReportOut (importées, rejetées, erreurs)"])
```
