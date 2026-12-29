# Render Deployment

This repo is ready for a two-service Render deploy:

- `hms-cms-api`: Node/Express backend
- `hms-cms-frontend`: Vite static site

## Option 1: Blueprint deploy

1. Push this repo to GitHub.
2. In Render, choose **New > Blueprint**.
3. Select this repository.
4. Render will read `render.yaml`.
5. When prompted, enter the backend secrets:
   - `DATABASE_URL` (a Postgres connection string, for example from a free Neon project)
   - `TOKEN`
   - `IMAGEKIT_PRIVATE_KEY`
6. Create the Blueprint.

The frontend build uses:

```text
VITE_API_URL=https://hms-cms-api.onrender.com/api
```

The backend CORS setting uses:

```text
FRONTEND_URL=https://hms-cms-frontend.onrender.com
```

If Render gives either service a different URL, update these environment variables in the Render dashboard and redeploy.

## Option 2: Manual deploy

Backend web service:

- Root Directory: `.`
- Runtime: Node
- Build Command: `npm ci`
- Start Command: `npm start`
- Health Check Path: `/api/health`
- Environment Variables:
  - `NODE_ENV=production`
  - `DATABASE_URL=<your Postgres connection string>`
  - `TOKEN=<your JWT token>`
  - `IMAGEKIT_PRIVATE_KEY=<your ImageKit private key>`
  - `FRONTEND_URL=<your frontend Render URL>`

Frontend static site:

- Root Directory: `frontend`
- Build Command: `npm ci && npm run build`
- Publish Directory: `dist`
- Rewrite Rule: `/*` -> `/index.html`
- Environment Variables:
  - `VITE_API_URL=<your backend Render URL>/api`
