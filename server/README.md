# SnapDex multiplayer API

## Local

```bash
cd server
npm install
npm start
```

## Always-on (Render)

1. Push `server/` to GitHub (or connect the folder).
2. On [render.com](https://render.com) → New → Blueprint → select `render.yaml`.
3. Copy the service URL (e.g. `https://snapdex-api.onrender.com`).
4. Put that URL into `app.config.js` → `extra.apiUrl` (and rebuild the app).

Free Render services sleep after idle; first request may take ~30s.
