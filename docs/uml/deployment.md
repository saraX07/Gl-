# Diagramme de Déploiement — QuizArena

```mermaid
flowchart LR
    Client["Navigateur Client\n(Desktop / Mobile)"]
    FE["Frontend React + Vite\n(Vercel / Cloudflare Pages)"]
    BE["Backend FastAPI\n(Render Web Service)"]
    DB[("PostgreSQL\n(Supabase)")]
    Ext["API Externe\n(Open Trivia DB - opentdb.com)"]

    Client -- "HTTPS" --> FE
    Client -- "HTTPS / REST + JWT" --> BE
    BE -- "TLS / PostgreSQL (SQLAlchemy)" --> DB
    BE -- "HTTPS (timeout 6s)" --> Ext
```
