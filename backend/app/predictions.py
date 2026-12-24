from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Ball, Leaderboard, Match, Prediction, User

BUCKETS = ("0-5", "6-10", "11+")


def bucket_for_runs(runs: int) -> str:
    if runs <= 5:
        return "0-5"
    if runs <= 10:
        return "6-10"
    return "11+"


def next_predictable_over(db: Session, match_id: str, innings: int, legal_balls: int) -> int:
    current_over = legal_balls // 6
    match = db.get(Match, match_id)
    current_start_seq = match.current_start_seq if match else 0
    current_over_started = db.scalar(
        select(Ball.id)
        .where(
            Ball.match_id == match_id,
            Ball.seq > current_start_seq,
            Ball.innings == innings,
            Ball.over == current_over,
        )
        .limit(1)
    ) is not None
    return current_over + int(current_over_started)


def points_for_prediction(predicted_bucket: str, actual_bucket: str) -> int:
    if predicted_bucket == actual_bucket:
        return 10
    try:
        p_idx = BUCKETS.index(predicted_bucket)
        a_idx = BUCKETS.index(actual_bucket)
    except ValueError:
        return 0
    if abs(p_idx - a_idx) == 1:
        return 3
    return 0


def score_over_predictions(db: Session, match_id: str, innings: int, over_number: int) -> int:
    """
    Score all unscored predictions for a completed over.
    Idempotent: ignores already-scored predictions to prevent duplicate scoring.
    Returns number of predictions scored.
    """
    unscored = db.scalars(
        select(Prediction).where(
            Prediction.match_id == match_id,
            Prediction.innings == innings,
            Prediction.over_number == over_number,
            Prediction.is_scored.is_(False),
        )
    ).all()

    if not unscored:
        return 0

    match = db.get(Match, match_id)
    current_start_seq = match.current_start_seq if match else 0
    over_balls = db.scalars(
        select(Ball).where(
            Ball.match_id == match_id,
            Ball.seq > current_start_seq,
            Ball.innings == innings,
            Ball.over == over_number,
        )
    ).all()

    actual_runs = sum(b.runs for b in over_balls)
    actual_bucket = bucket_for_runs(actual_runs)
    now = datetime.now(timezone.utc)

    for pred in unscored:
        pts = points_for_prediction(pred.bucket, actual_bucket)
        pred.actual_runs = actual_runs
        pred.actual_bucket = actual_bucket
        pred.points_awarded = pts
        pred.is_scored = True
        pred.scored_at = now

        lb = db.scalar(
            select(Leaderboard).where(
                Leaderboard.match_id == match_id,
                Leaderboard.user_id == pred.user_id,
            )
        )
        if not lb:
            user = db.get(User, pred.user_id)
            lb = Leaderboard(
                match_id=match_id,
                user_id=pred.user_id,
                username=user.name if user else f"Fan #{pred.user_id}",
                total_points=0,
                correct_predictions=0,
                adjacent_predictions=0,
                total_predictions=0,
            )
            db.add(lb)

        lb.total_points += pts
        lb.total_predictions += 1
        if pts == 10:
            lb.correct_predictions += 1
        elif pts == 3:
            lb.adjacent_predictions += 1
        lb.updated_at = now

    db.flush()
    return len(unscored)


def get_leaderboard_entries(db: Session, match_id: str, limit: int = 50) -> list[dict]:
    rows = db.scalars(
        select(Leaderboard)
        .where(Leaderboard.match_id == match_id)
        .order_by(
            Leaderboard.total_points.desc(),
            Leaderboard.correct_predictions.desc(),
            Leaderboard.adjacent_predictions.desc(),
            Leaderboard.username.asc(),
        )
        .limit(limit)
    ).all()

    entries = []
    for idx, row in enumerate(rows, start=1):
        entries.append(
            {
                "rank": idx,
                "userId": row.user_id,
                "username": row.username,
                "totalPoints": row.total_points,
                "correctPredictions": row.correct_predictions,
                "adjacentPredictions": row.adjacent_predictions,
                "totalPredictions": row.total_predictions,
            }
        )
    return entries
