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
