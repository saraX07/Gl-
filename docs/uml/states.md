# Diagramme d'États-Transitions — Cycle de vie d'une Tentative (`Attempt`)

```mermaid
stateDiagram-v2
    [*] --> in_progress : POST /api/attempts/start/{quiz_id}\n[quiz publié et banque suffisante]

    in_progress --> completed : POST /api/attempts/{id}/submit\n[now <= started_at + duration + marge_réseau]
    in_progress --> expired : POST /api/attempts/{id}/submit\n[now > started_at + duration + marge_réseau]
    in_progress --> expired : Reprise tentative\n[now > expires_at]

    completed --> [*] : Correction finale enregistrée\n(double soumission interdite -> 409)
    expired --> [*] : Soumission refusée (409)
```
