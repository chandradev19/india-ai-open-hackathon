import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from app.config import get_settings
from app.database import SessionLocal, init_db
from app.models import Ball
from app.routers import admin, ask, auth, chat, health, matches, predictions
from app.seed import seed_admin_and_demo
from app.simulator import ball_to_event, simulator_service
from app.ws_manager import ws_manager

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    init_db()
    with SessionLocal() as db:
        seed_admin_and_demo(db)

    if settings.simulator_enabled:
        simulator_service.start()

    try:
        yield
    finally:
        await simulator_service.stop()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Krikbuzz Live API",
        description="Real-time cricket match centre with WebSockets, predictions, moderation, and Gemini AI.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(matches.router)
    app.include_router(predictions.router)
    app.include_router(chat.router)
    app.include_router(ask.router)
    app.include_router(admin.router)

    @app.get("/")
    def root():
        return {
            "app": "Krikbuzz Live API",
            "docs": "/docs",
            "health": "/api/health",
            "websocket": "/ws?matchId=demo&since=0",
        }

    @app.websocket("/ws")
    async def websocket_endpoint(
        websocket: WebSocket,
        matchId: str = Query(default="demo"),
        since: int = Query(default=0, ge=-1),
    ):
        with SessionLocal() as db:
            if since == -1:
                from app.models import Match

                m = db.get(Match, matchId)
                replay_events = []
                initial_seq = m.last_seq if m else 0
            else:
                missed_balls = db.scalars(
                    select(Ball)
                    .where(Ball.match_id == matchId, Ball.seq > since)
                    .order_by(Ball.seq.asc())
                ).all()
                replay_events = [ball_to_event(b) for b in missed_balls]
                initial_seq = since

        client = await ws_manager.connect(websocket, matchId, replay_events, initial_seq=initial_seq)
        try:
            while True:
                data = await websocket.receive_text()
                if data.strip().lower() == "ping":
                    await websocket.send_json({"type": "pong", "matchId": matchId})
        except WebSocketDisconnect:
            await ws_manager.disconnect(client)
        except Exception:
            await ws_manager.disconnect(client)

    return app


app = create_app()
