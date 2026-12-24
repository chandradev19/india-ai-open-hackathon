from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai_service import moderate_chat_message
from app.auth import get_current_user
from app.database import get_db
from app.models import ChatMessage, Match, User
from app.rate_limit import chat_rate_limiter
from app.schemas import ChatCreate, ChatListResponse, ChatMessageOut
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api/matches", tags=["Fan Chat"])


@router.get("/{match_id}/chat", response_model=ChatListResponse)
def get_chat_messages(
    match_id: str,
    limit: int = Query(default=60, ge=1, le=200),
    db: Session = Depends(get_db),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    rows = db.scalars(
        select(ChatMessage)
        .where(ChatMessage.match_id == match_id, ChatMessage.is_blocked.is_(False))
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
    ).all()

    messages = [
        ChatMessageOut(
            id=r.id,
            matchId=r.match_id,
            userId=r.user_id,
            username=r.username,
            message=r.message,
            createdAt=r.created_at,
        )
        for r in reversed(rows)
    ]
    return ChatListResponse(matchId=match_id, messages=messages)


@router.post("/{match_id}/chat", response_model=ChatMessageOut, status_code=status.HTTP_201_CREATED)
async def post_chat_message(
    match_id: str,
    payload: ChatCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    # Enforce 5 messages per 10 seconds per user per match
    rate_key = f"{match_id}:{user.id}"
    allowed, retry_after = chat_rate_limiter.allow(rate_key)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded (max 5 messages per 10s). Try again in {retry_after:.1f}s.",
            headers={"Retry-After": str(round(retry_after, 1))},
        )

    text = (payload.text or payload.message or "").strip()
    is_blocked, reason = await moderate_chat_message(text)
    if is_blocked:
        # Log blocked attempt for admin moderation visibility
        blocked_row = ChatMessage(
            match_id=match_id,
            user_id=user.id,
            username=user.name,
            message=text,
            is_blocked=True,
            moderation_reason=reason,
        )
        db.add(blocked_row)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=reason or "Message blocked by content moderation.",
        )

    row = ChatMessage(
        match_id=match_id,
        user_id=user.id,
        username=user.name,
        message=text,
        is_blocked=False,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    msg_out = ChatMessageOut(
        id=row.id,
        matchId=row.match_id,
        userId=row.user_id,
        username=row.username,
        message=row.message,
        createdAt=row.created_at,
    )

    await ws_manager.broadcast_event(
        match_id,
        {
            "type": "chat",
            "id": row.id,
            "matchId": row.match_id,
            "userId": row.user_id,
            "username": row.username,
            "message": row.message,
            "createdAt": row.created_at.isoformat(),
        },
    )

    return msg_out
