from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.models import Ball, ChatMessage, Match, Prediction, User
from app.simulator import simulator_service
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/overview")
def admin_overview(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.scalars(select(User).order_by(User.created_at.desc()).limit(100)).all()
    recent_chat = db.scalars(select(ChatMessage).order_by(ChatMessage.created_at.desc()).limit(50)).all()
    matches = db.scalars(select(Match).order_by(Match.created_at)).all()

    total_balls = db.scalar(select(func.count(Ball.id))) or 0
    total_predictions = db.scalar(select(func.count(Prediction.id))) or 0
    blocked_messages = db.scalar(
        select(func.count(ChatMessage.id)).where(ChatMessage.is_blocked.is_(True))
    ) or 0

    return {
        "stats": {
            "total_users": len(users),
            "total_matches": len(matches),
            "total_balls": total_balls,
            "total_predictions": total_predictions,
            "blocked_messages": blocked_messages,
            "active_ws_connections": ws_manager.connection_count(),
            "simulator_running": simulator_service.is_running,
        },
        "matches": [
            {
                "id": m.id,
                "title": m.title,
                "status": m.status,
                "is_simulating": m.is_simulating,
                "last_seq": m.last_seq,
                "current_innings": m.current_innings,
                "match_number": m.match_number,
            }
            for m in matches
        ],
        "users": [
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "role": u.role,
                "created_at": u.created_at.isoformat(),
            }
            for u in users
        ],
        "recent_chat": [
            {
                "id": c.id,
                "match_id": c.match_id,
                "username": c.username,
                "message": c.message,
                "is_blocked": c.is_blocked,
                "moderation_reason": c.moderation_reason,
                "created_at": c.created_at.isoformat(),
            }
            for c in recent_chat
        ],
    }
