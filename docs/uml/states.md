# Diagramme d'États-Transitions — Cycle de vie d'une Tentative (`Attempt`)

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS : POST /api/attempts/start/{quiz_id}\n[quiz publié et banque suffisante]

    IN_PROGRESS --> SUBMITTED : POST /api/attempts/{id}/submit\n[now <= started_at + durée + marge_réseau]
    IN_PROGRESS --> EXPIRED : POST /api/attempts/{id}/submit\n[now > started_at + durée + marge_réseau]
    IN_PROGRESS --> EXPIRED : Reprise tentative\n[now > expires_at]

    SUBMITTED --> [*] : Correction finale enregistrée\n(double soumission interdite -> 409)
    EXPIRED --> [*] : Soumission refusée (409)
```
