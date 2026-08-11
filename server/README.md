# SnapDex multiplayer API

Production URL: **https://snapdex-api.onrender.com**

Phones talk to this URL only. You do **not** need to run this on your PC for the app to work.

## Deploy (Render)

1. Push this `server/` folder to a GitHub repo (or connect existing).
2. [render.com](https://render.com) → Blueprint / existing `snapdex-api` → deploy latest.
3. Keep env `JWT_SECRET` stable (do not rotate casually — logs everyone out).

Free tier sleeps when idle; `/health` wake may take ~30–60s. Client already retries.

## Local debug only

```bash
cd server
npm install
npm start
```

Then temporarily set `EXPO_PUBLIC_API_URL=http://YOUR_LAN_IP:3001` — not for daily use.
