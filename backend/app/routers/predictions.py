from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Ball, Innings, Match, Prediction, User
from app.predictions import get_leaderboard_entries, next_predictable_over
from app.schemas import LeaderboardEntry, LeaderboardResponse, PredictionCreate, PredictionOut

router = APIRouter(prefix="/api/matches", tags=["Predictions & Leaderboard"])


@router.post("/{match_id}/predictions", response_model=PredictionOut, status_code=status.HTTP_201_CREATED)
def submit_prediction(
    match_id: str,
    payload: PredictionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    innings_num = payload.innings if payload.innings is not None else match.current_innings
    innings = db.scalar(
        select(Innings).where(
            Innings.match_id == match_id,
            Innings.innings_number == innings_num,
        )
    )
    if not innings:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Innings not found.")

    target_over = next_predictable_over(db, match_id, innings_num, innings.legal_balls)
    if payload.over is not None and payload.over != target_over:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Predictions are only open for the next unstarted over ({target_over + 1}).",
        )

    if target_over < 0 or target_over >= match.max_overs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Over must be between 0 and {match.max_overs - 1}.",
        )

    # Illegal deliveries also start an over, even though they do not advance legal_balls.
    over_started = db.scalar(
        select(Ball.id)
        .where(
            Ball.match_id == match_id,
            Ball.seq > match.current_start_seq,
            Ball.innings == innings_num,
            Ball.over == target_over,
        )
        .limit(1)
    ) is not None
    if over_started or innings.is_completed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Predictions for over {target_over + 1} are locked because the over has already started.",
        )

    existing = db.scalar(
        select(Prediction).where(
            Prediction.match_id == match_id,
            Prediction.user_id == user.id,
            Prediction.innings == innings_num,
            Prediction.over_number == target_over,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"You have already submitted a prediction for over {target_over + 1}.",
        )

    pred = Prediction(
        match_id=match_id,
        user_id=user.id,
        innings=innings_num,
        over_number=target_over,
        bucket=payload.bucket,
    )
    db.add(pred)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate prediction for this over is not allowed.",
        )
    db.refresh(pred)

    return PredictionOut(
        id=pred.id,
        matchId=pred.match_id,
        userId=pred.user_id,
        innings=pred.innings,
        over=pred.over_number,
        bucket=pred.bucket,
        actualRuns=pred.actual_runs,
        actualBucket=pred.actual_bucket,
        pointsAwarded=pred.points_awarded,
        isScored=pred.is_scored,
        createdAt=pred.created_at,
    )


@router.get("/{match_id}/predictions/me", response_model=list[PredictionOut])
def my_predictions(
    match_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(Prediction)
        .where(Prediction.match_id == match_id, Prediction.user_id == user.id)
        .order_by(Prediction.innings.desc(), Prediction.over_number.desc())
        .limit(30)
    ).all()
    return [
        PredictionOut(
            id=p.id,
            matchId=p.match_id,
            userId=p.user_id,
            innings=p.innings,
            over=p.over_number,
            bucket=p.bucket,
            actualRuns=p.actual_runs,
            actualBucket=p.actual_bucket,
            pointsAwarded=p.points_awarded,
            isScored=p.is_scored,
            createdAt=p.created_at,
        )
        for p in rows
    ]


@router.get("/{match_id}/leaderboard", response_model=LeaderboardResponse)
def get_leaderboard(match_id: str, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    entries = [LeaderboardEntry(**e) for e in get_leaderboard_entries(db, match_id)]
    return LeaderboardResponse(matchId=match_id, entries=entries)
