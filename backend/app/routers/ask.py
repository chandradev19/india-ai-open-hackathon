from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.ai_service import answer_match_question
from app.database import get_db
from app.models import Match
from app.schemas import AskRequest, AskResponse

router = APIRouter(prefix="/api/matches", tags=["AI Assistant"])


@router.post("/{match_id}/ask", response_model=AskResponse)
async def ask_the_match(
    match_id: str,
    payload: AskRequest,
    db: Session = Depends(get_db),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    result = await answer_match_question(db, match, payload.question.strip())
    return AskResponse(**result)
