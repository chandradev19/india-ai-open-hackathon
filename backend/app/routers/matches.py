from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai_service import compute_match_stats
from app.auth import require_admin
from app.database import get_db
from app.models import Ball, Innings, Match, User
from app.predictions import next_predictable_over
from app.schemas import BallsListResponse, InningsOut, MatchOut, SimulateRequest, SimulateResponse
from app.simulator import ball_to_event, emit_ball_and_broadcast, reset_match
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api/matches", tags=["Matches"])


def _serialize_match(db: Session, match: Match) -> MatchOut:
    innings_rows = db.scalars(
        select(Innings).where(Innings.match_id == match.id).order_by(Innings.innings_number)
    ).all()

    innings_out = []
    next_pred_over = 0
    for inn in innings_rows:
        overs_display = f"{inn.legal_balls // 6}.{inn.legal_balls % 6}"
        run_rate = f"{inn.total_runs / (inn.legal_balls / 6):.2f}" if inn.legal_balls > 0 else "0.00"
        innings_out.append(
            InningsOut(
                innings_number=inn.innings_number,
                batting_team=inn.batting_team,
                batting_code=inn.batting_code,
                bowling_team=inn.bowling_team,
                bowling_code=inn.bowling_code,
                total_runs=inn.total_runs,
                wickets=inn.wickets,
                legal_balls=inn.legal_balls,
                overs_display=overs_display,
                run_rate=run_rate,
                extras=inn.extras,
                target=inn.target,
                striker=inn.striker,
                non_striker=inn.non_striker,
                current_bowler=inn.current_bowler,
                is_completed=inn.is_completed,
            )
        )
        if inn.innings_number == match.current_innings:
            next_pred_over = (
                match.max_overs
                if inn.is_completed
                else next_predictable_over(db, match.id, inn.innings_number, inn.legal_balls)
            )

    last_six_rows = db.scalars(
        select(Ball)
        .where(Ball.match_id == match.id, Ball.seq > match.current_start_seq)
        .order_by(Ball.seq.desc())
        .limit(6)
    ).all()
    last_six = [ball_to_event(b) for b in reversed(last_six_rows)]

    stats = compute_match_stats(db, match)

    return MatchOut(
        id=match.id,
        title=match.title,
        series=match.series,
        venue=match.venue,
        format=match.format,
        max_overs=match.max_overs,
        team_a=match.team_a,
        team_a_code=match.team_a_code,
        team_b=match.team_b,
        team_b_code=match.team_b_code,
        status=match.status,
        current_innings=match.current_innings,
        toss_info=match.toss_info,
        result_text=match.result_text,
        is_simulating=match.is_simulating,
        last_seq=match.last_seq,
        current_start_seq=match.current_start_seq,
        match_number=match.match_number,
        innings=innings_out,
        last_six=last_six,
        next_predictable_over=next_pred_over,
        batting_stats=stats["all_batters"],
        bowling_stats=stats["all_bowlers"],
        updated_at=match.updated_at,
    )


@router.get("", response_model=list[MatchOut])
def list_matches(db: Session = Depends(get_db)):
    matches = db.scalars(select(Match).order_by(Match.created_at)).all()
    return [_serialize_match(db, m) for m in matches]


@router.get("/{match_id}", response_model=MatchOut)
def get_match(match_id: str, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")
    return _serialize_match(db, match)


@router.get("/{match_id}/balls", response_model=BallsListResponse)
def get_match_balls(
    match_id: str,
    since: int = Query(default=0, ge=0),
    limit: int = Query(default=500, ge=1, le=2000),
    db: Session = Depends(get_db),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    balls = db.scalars(
        select(Ball)
        .where(Ball.match_id == match_id, Ball.seq > since)
        .order_by(Ball.seq.asc())
        .limit(limit)
    ).all()

    events = [ball_to_event(b) for b in balls]
    return BallsListResponse(
        matchId=match_id,
        since=since,
        count=len(events),
        lastSeq=match.last_seq,
        balls=events,
    )


@router.post("/{match_id}/simulate", response_model=SimulateResponse)
async def simulate_match(
    match_id: str,
    payload: SimulateRequest = SimulateRequest(),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    generated = []
    if payload.action == "start":
        match.is_simulating = True
        db.commit()
        msg = f"Simulation started for match '{match_id}'."
    elif payload.action == "pause":
        match.is_simulating = False
        db.commit()
        msg = f"Simulation paused for match '{match_id}'."
    elif payload.action == "reset":
        match = reset_match(db, match_id, keep_seq=True)
        await ws_manager.broadcast_event(
            match_id,
            {"type": "match_reset", "matchId": match_id, "matchNumber": match.match_number},
        )
        msg = f"Match '{match_id}' reset to innings 1 (Match #{match.match_number})."
    else:  # step
        for _ in range(payload.count):
            ev = await emit_ball_and_broadcast(match_id, async_commentary=True)
            if ev:
                generated.append(ev)
        db.refresh(match)
        msg = f"Simulated {len(generated)} delivery(s) for match '{match_id}'."

    await ws_manager.broadcast_event(
        match_id,
        {
            "type": "match_status",
            "matchId": match_id,
            "isSimulating": match.is_simulating,
            "status": match.status,
            "lastSeq": match.last_seq,
        },
    )

    return SimulateResponse(
        matchId=match_id,
        action=payload.action,
        is_simulating=match.is_simulating,
        last_seq=match.last_seq,
        generated_balls=generated,
        message=msg,
    )
