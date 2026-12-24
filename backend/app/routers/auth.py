from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_user, hash_password, verify_password
from app.database import get_db
from app.models import Leaderboard, Prediction, User
from app.predictions import get_leaderboard_entries
from app.schemas import AuthResponse, LoginRequest, SignupRequest, UserOut

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role="fan",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email, user.role)
    return AuthResponse(token=token, access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.scalar(select(User).where(User.email == email))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.id, user.email, user.role)
    return AuthResponse(token=token, access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.get("/profile")
def get_profile(
    match_id: str = "demo",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lb_rows = get_leaderboard_entries(db, match_id, limit=500)
    my_lb = next((e for e in lb_rows if e["userId"] == user.id), None)

    preds = db.scalars(
        select(Prediction)
        .where(Prediction.user_id == user.id)
        .order_by(Prediction.created_at.desc())
        .limit(50)
    ).all()

    scored = [p for p in preds if p.is_scored]
    correct = sum(1 for p in scored if p.points_awarded == 10)
    adjacent = sum(1 for p in scored if p.points_awarded == 3)
    accuracy = round((correct / len(scored)) * 100, 1) if scored else 0.0

    # Aggregate across all matches if user has predictions elsewhere
    all_lb = db.scalars(select(Leaderboard).where(Leaderboard.user_id == user.id)).all()
    total_points = sum(r.total_points for r in all_lb)

    return {
        "user": UserOut.model_validate(user),
        "matchId": match_id,
        "rank": my_lb["rank"] if my_lb else None,
        "totalPoints": total_points,
        "correctPredictions": correct,
        "adjacentPredictions": adjacent,
        "totalPredictions": len(preds),
        "scoredPredictions": len(scored),
        "accuracyPercent": accuracy,
        "predictions": [
            {
                "id": p.id,
                "matchId": p.match_id,
                "innings": p.innings,
                "over": p.over_number,
                "bucket": p.bucket,
                "actualRuns": p.actual_runs,
                "actualBucket": p.actual_bucket,
                "pointsAwarded": p.points_awarded,
                "isScored": p.is_scored,
                "createdAt": p.created_at.isoformat(),
            }
            for p in preds
        ],
    }
