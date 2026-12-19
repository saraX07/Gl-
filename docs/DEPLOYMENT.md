# Guide de Déploiement Gratuit — QuizArena

## 1. Base de données PostgreSQL (Supabase)

1. Créer un projet gratuit sur [Supabase](https://supabase.com).
2. Récupérer l'URI de connexion PostgreSQL (Transaction / Session pooler ou Direct connection).
3. Depuis `backend/`, appliquer les migrations et le seeding :
   ```bash
   alembic upgrade head
   python seed.py
   ```

## 2. Backend FastAPI (Render)

1. Créer un **Web Service** gratuit sur [Render](https://render.com) connecté au dépôt GitHub.
2. Configurer :
   - **Root Directory** : `backend`
   - **Build Command** : `pip install -r requirements.txt`
   - **Start Command** : `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Variables d'environnement requises sur Render :
   - `DATABASE_URL` : URI PostgreSQL Supabase
   - `JWT_SECRET_KEY` : longue clé secrète aléatoire
   - `JWT_ALGORITHM` : `HS256`
   - `JWT_EXPIRE_MINUTES` : `60`
   - `CORS_ORIGINS` : URL publique du frontend déployé (ex. `https://quizarena.vercel.app`)

## 3. Frontend React + Vite (Vercel / Cloudflare Pages)

1. Connecter le dépôt GitHub à [Vercel](https://vercel.com) ou Cloudflare Pages.
2. Configurer :
   - **Root Directory** : `frontend`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
3. Variable d'environnement requise :
   - `VITE_API_URL` : URL publique du backend Render (ex. `https://quizarena-api.onrender.com`)
4. Avant le déploiement final, repasser `ALLOW_DIRECT_PREVIEW = false` dans `frontend/src/components/ProtectedRoute.jsx`.
