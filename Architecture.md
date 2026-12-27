# Architecture

## Diagram

```mermaid
flowchart LR
  C[React client] -->|REST /api| A[Express API]
  C <-->|WebSocket /ws| H[WebSocket hub]
  S[Ball simulator] -->|store ball| DB[(MongoDB)]
  S -->|ball.created| B{{Event bus}}
  B --> H
  B --> M[Commentary queue]
  B --> P[Prediction scorer]
  B --> N[Wicket push]
  A --> DB
  A -->|chat.created| B
  H --> DB
  P --> DB
  M --> DB
  M --> L[LLM]
  M -->|commentary.ready| B
  A --> L
```

The API, WebSocket hub and simulator run in one Node process. `compose.js` wires them together, and they talk through an in-process event bus.

## How a ball travels

1. The simulator picks an outcome and takes the next `seq` with an atomic `$inc`.
2. The ball is stored, then `ball.created` is emitted.
3. The hub sends it to every fan of the match.
4. Commentary is generated afterwards and sent as a separate message, so the AI never delays the feed.

Before each ball the simulator checks whether another copy of the server has bowled, and rebuilds the score from the database if so. This is a safeguard, not a lock: run only one simulator.

## Reconnect and replay

The client connects with `since=<last seq>`. The hub adds it to the match room first, holds live messages, sends the stored balls after `since` in order, then releases the held messages. Balls already sent are skipped by `seq`. A new visitor (`since=0`) gets only the last two innings; older balls are loaded on request. When the phone comes back online, the client opens a new socket and shows all missed balls in one step, so the screen jumps to the current over.

## Data model

| Collection | Main fields | Rule enforced by the database |
|---|---|---|
| User | name, email, passwordHash, role, suspended, isOwner | Unique email |
| Match | _id, title, venue, teams, lastSeq | `_id` such as `demo` |
| Ball | matchId, seq, innings, over, runs, extras, extraType, legal, wicket, batter, bowler, commentary | Unique (matchId, seq) |
| Prediction | userId, matchId, innings, over, bucket, scored, points | Unique (userId, matchId, innings, over) |
| ChatMessage | matchId, userId, name, text | Indexed by match and time |
| PushSubscription | matchId, endpoint, keys | Unique endpoint |

## Security and AI guardrails

- Passwords are hashed with bcrypt. Tokens are JWTs that expire after 7 days.
- Protected requests re-read the user's role and suspension, cached for 5 seconds.
- Chat: 5 messages per 10 seconds, then a word list and an LLM check. Blocked messages get HTTP 422.
- Ask the match: common questions are answered in code. For others, the LLM receives only current-innings facts, and an answer with an unknown number or player name is refused.
- Commentary that contradicts the ball data is replaced by a template.

These checks reduce invented statistics but cannot rule them out. A real number could still be attached to the wrong player.

## Trade-offs and limits

| Choice | Benefit | Limit |
|---|---|---|
| One process | Simple to deploy | One server is the whole capacity and a single point of failure |
| In-memory event bus, rate limits and user cache | No extra services | Not shared between servers |
| MongoDB keeps every ball | Full replay | Storage keeps growing |
| Native WebSockets | Small and direct | Reconnect logic is written by hand |
| If the LLM is down, chat uses only the word list | Chat stays available | Weaker moderation |

## At 100,000 fans

The single server is the first limit: every ball has to be written to every connection by one process, and each reconnect reads from the database. The next steps would be several hub servers connected by Redis pub/sub, one separate simulator so balls are not produced twice, shared rate limits in Redis, and a cache of recent balls for replay.
