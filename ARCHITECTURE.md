# Krikbuzz Live — System Architecture

```mermaid
flowchart LR
  subgraph Client["Next.js Frontend (Vercel)"]
    UI["Landing / Live Match / Admin"]
    WSClient["useMatchSocket Hook (seq replay)"]
  end

  subgraph API["FastAPI Backend (Render)"]
    REST["REST Routers (/api/*)"]
    WSMgr["MatchWebSocketManager"]
    Sim["Background Simulator (3s/ball)"]
    Pred["Prediction Scoring Engine"]
    AI["Gemini AI Service + Fallbacks"]
    RL["Sliding Window Rate Limiter"]
  end

  subgraph Data["PostgreSQL (Supabase)"]
    DB[("users, matches, innings, balls,\npredictions, leaderboard, chat_messages")]
  end

  UI -->|HTTPS + JWT| REST
  WSClient <-->|WSS /ws?matchId=demo&since=N| WSMgr
  REST --> DB
  REST --> RL
  REST --> AI
  Sim --> Pred
  Sim --> DB
  Sim --> WSMgr
  Sim -.->|Async task| AI
  Pred --> DB
  WSMgr -->|Replay missed balls| DB
```

## Data Model (PostgreSQL / SQLAlchemy)

- `users` (`id`, `name`, `email` UNIQUE, `password_hash`, `role` IN `('fan','admin')`, `created_at`)
- `matches` (`id`, `title`, `status`, `current_innings`, `is_simulating`, `last_seq`, `match_number`)
- `innings` (`id`, `match_id` FK, `innings_number`, `batting_team`, `total_runs`, `wickets`, `legal_balls`, `target`, UNIQUE `(match_id, innings_number)`)
- `balls` (`id`, `match_id` FK, `seq`, `innings`, `over`, `ball`, `runs`, `wicket`, `commentary`, UNIQUE `(match_id, seq)`)
- `predictions` (`id`, `match_id` FK, `user_id` FK, `innings`, `over_number`, `bucket`, `points_awarded`, `is_scored`, UNIQUE `(match_id, user_id, innings, over_number)`)
- `leaderboard` (`id`, `match_id` FK, `user_id` FK, `total_points`, `correct_predictions`, UNIQUE `(match_id, user_id)`)
- `chat_messages` (`id`, `match_id` FK, `user_id` FK, `message`, `is_blocked`, `moderation_reason`, `created_at`)

## Key Architectural Decisions

1. **Monotonic Sequence Numbers (`seq`):**
   Every ball stored for a match gets a strictly increasing `seq` unique per `(match_id, seq)`. On WebSocket connection or reconnection (`/ws?matchId=demo&since={lastSeq}`), the server replays every missed ball with `seq > since` in ascending order, emits `replay_complete`, and transitions seamlessly to live broadcasts. Per-client `asyncio.Lock` and `last_sent_seq` tracking guarantee ordered, duplicate-free delivery. `current_start_seq` marks the active demo-match run so resets preserve replay history without mixing prior runs into current statistics.

2. **Non-Blocking AI Commentary:**
   When a delivery is simulated, a crisp fallback broadcast line is saved immediately and the ball event is broadcast to all connected clients. Gemini commentary runs asynchronously in a background `asyncio` task and pushes a `commentary_update` event once ready, ensuring score updates are never delayed by external AI latency.

3. **Strictly Grounded AI Q&A:**
   `POST /api/matches/{id}/ask` computes a real-time statistical snapshot directly from the `balls` and `innings` tables. Both Gemini and the deterministic fallback engine are instructed to answer strictly from that snapshot and explicitly state when information is unavailable.

4. **Database Integrity & Idempotent Scoring:**
   - `predictions` enforces `UNIQUE (match_id, user_id, innings, over_number)` so each fan can submit only one prediction per over.
   - Scoring checks `is_scored = false` inside the transaction before awarding `10` (exact) or `3` (adjacent) points and updating `leaderboard`, guaranteeing no duplicate points even on retries.
   - `chat_messages` stores both approved and blocked messages (`is_blocked`, `moderation_reason`) so admins can audit moderation events while the public chat only displays approved messages.

## Hackathon Walkthrough Q&A

1. **How does a reconnecting fan get missed balls without duplicates or gaps?**
   - Every delivery is persisted with a strictly increasing integer `seq` (`UNIQUE (match_id, seq)`).
   - The client tracks `lastSeqRef` and reconnects to `/ws?matchId=demo&since={lastSeq}`.
   - Inside `MatchWebSocketManager.connect()`, the server registers the client under its per-client `asyncio.Lock`, queries `Ball.seq > since ORDER BY seq ASC`, sends each missed ball while advancing `client.last_sent_seq`, emits `replay_complete`, and any concurrent `broadcast_ball(seq)` skips `seq <= client.last_sent_seq`—preventing both missed balls and duplicates.

2. **How do we stop the AI from inventing statistics?**
   - `POST /api/matches/{id}/ask` computes a deterministic `stats_snapshot` directly from PostgreSQL `balls` and `innings` rows (`compute_match_stats`).
   - Both Gemini (`systemInstruction`) and the local `database_grounded_engine` are strictly constrained to that JSON snapshot and explicitly respond that information is unavailable for unstored data (e.g., weather, umpires, crowd).

3. **What breaks first at 100,000 concurrent fans, and how do we scale?**
   - **First bottleneck:** Single-process WebSocket fan-out + DB connection pool saturation (100k open sockets on one Uvicorn worker hits file-descriptor limits, event-loop serialization on `send_json`, and SQLite/Postgres connection limits).
   - **Scaling path:** Horizontally scale stateless FastAPI WS pods behind a load balancer using **Redis Pub/Sub** (`G1`) so the simulator publishes once and each pod fans out to its local ~10k sockets; cache recent balls (`since` replay window) and `GET /api/matches/demo` in Redis; and put PgBouncer in front of PostgreSQL.
