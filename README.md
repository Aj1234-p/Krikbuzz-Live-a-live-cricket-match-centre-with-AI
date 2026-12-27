# Krikbuzz Live

A real-time cricket match centre: live scoreboard, ball-by-ball feed, predictions, leaderboard, fan chat and "Ask the match". A simulator plays an endless demo match with the id `demo`.

**Live link:** https://krikbuzz-live-a-live-cricket-match-fd99.onrender.com/

## Tech stack

- **Client:** React 19, Vite
- **Server:** Node.js, Express 5, native WebSockets (`ws`)
- **Database:** MongoDB (Mongoose)
- **AI:** any OpenAI-compatible provider (default: Groq), with templates and rule-based answers as fallback

## Setup

You need Node.js 22 (22.12 or newer) and a MongoDB database.

```bash
git clone https://github.com/Aj1234-p/Krikbuzz-Live-a-live-cricket-match-centre-with-AI
cd Krikbuzz-Live-a-live-cricket-match-centre-with-AI

npm install --prefix server
npm install --prefix client

cp server/.env.example server/.env   # then fill in the values
npm run seed:admin --prefix server
```

Run in two terminals:

```bash
npm run dev --prefix server      # API and WebSocket on port 4000
npm run dev --prefix client      # Vite, proxies to the server
```

### Production

One server serves both the API and the built client.

```bash
npm install --prefix client --include=dev
npm run build --prefix client
npm install --prefix server
npm start --prefix server
```

## Environment variables

See `server/.env.example`. Run only one server with the simulator on per database; set `SIM_ENABLED=false` on any other copy. `MONGODB_URI` is required. Always set `JWT_SECRET` in production. Without `LLM_API_KEY` the app uses template commentary and rule-based answers. Without VAPID keys, wicket push is off.

## Tests

```bash
npm test --prefix server
npm test --prefix client
```

## Test logins

| Role | Email | Password |
|---|---|---|
| Fan | FILL_FAN_EMAIL | FILL_FAN_PASSWORD |
| Admin | FILL_ADMIN_EMAIL | FILL_ADMIN_PASSWORD |

## API

| Method and path | Access |
|---|---|
| `GET /api/health` | Public |
| `POST /api/auth/signup`, `POST /api/auth/login` | Public |
| `GET /api/matches`, `GET /api/matches/:id` | Public |
| `GET /api/matches/:id/balls?since=<seq>` | Public |
| `GET /api/matches/:id/leaderboard` | Public |
| `GET /api/matches/:id/predictions/open` | Public |
| `POST /api/matches/:id/predictions` | Logged in |
| `GET /api/matches/:id/predictions/me` | Logged in |
| `POST /api/matches/:id/chat` | Logged in |
| `POST /api/matches/:id/ask` | Public (rate limited) |
| `POST /api/matches/:id/simulate` | Admin |
| `/api/admin/users` routes | Admin |
| `GET /api/me` | Logged in |
| `WS /ws?matchId=<id>&since=<seq>` | Public |

## Feature status

| Feature | Status |
|---|---|
| M1 Auth and roles | Built |
| M2 Live feed and scorecard | Built |
| M3 Realtime and replay | Built. An automated test with 50 local clients passes; not load-tested on the live link |
| M4 Predictions and leaderboard | Built |
| M5 Fan chat, rate limit, moderation | Built |
| M6 AI commentary and Ask the match | Built |
| M7 Mobile UI and accessibility basics | Built |
| G1 Redis scale-out | Not built |
| G2 AI innings summary | Not built |
| Wicket push notifications | Partial: server side built; the service worker file is not in the repo |
| Offline scorecard (PWA) | Partial: last scorecard is saved on the device; no service worker, so the page cannot be reloaded offline |
| Voice "Ask the match" | Not built (Listen mode reads commentary aloud) |

## AI usage log

| Tool | Used for |
|---|---|
| Claude | Explaining how the code works, reviewing it against the brief, writing fixes for predictions, replay, reconnect, the older-balls button and over counting (with tests), drafting this README and ARCHITECTURE.md |
