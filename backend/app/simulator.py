import asyncio
import logging
import random
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.ai_service import fallback_commentary, generate_ai_commentary, generate_innings_highlights
from app.config import get_settings
from app.database import SessionLocal
from app.models import Ball, Innings, Match, Prediction
from app.predictions import get_leaderboard_entries, score_over_predictions
from app.seed import TEAM_A_BATTERS, TEAM_A_BOWLERS, TEAM_B_BATTERS, TEAM_B_BOWLERS
from app.ws_manager import ws_manager

logger = logging.getLogger(__name__)

WICKET_TYPES = ["caught", "bowled", "lbw", "caught behind", "stumped", "run out"]


def _format_overs(legal_balls: int) -> str:
    return f"{legal_balls // 6}.{legal_balls % 6}"


def _format_run_rate(runs: int, legal_balls: int) -> str:
    if legal_balls <= 0:
        return "0.00"
    return f"{runs / (legal_balls / 6):.2f}"


def ball_to_event(ball: Ball) -> dict:
    return {
        "type": "ball",
        "seq": ball.seq,
        "matchId": ball.match_id,
        "innings": ball.innings,
        "over": ball.over,
        "ball": ball.ball,
        "runs": ball.runs,
        "wicket": ball.wicket,
        "batRuns": ball.bat_runs,
        "extraRuns": ball.extra_runs,
        "extraType": ball.extra_type,
        "isLegal": ball.is_legal,
        "isBoundary": ball.is_boundary,
        "wicketType": ball.wicket_type,
        "dismissedPlayer": ball.dismissed_player,
        "batter": ball.batter,
        "nonStriker": ball.non_striker,
        "bowler": ball.bowler,
        "battingTeam": ball.batting_team,
        "bowlingTeam": ball.bowling_team,
        "totalRuns": ball.total_runs,
        "totalWickets": ball.total_wickets,
        "oversDisplay": ball.overs_display,
        "runRate": ball.run_rate,
        "label": ball.label,
        "commentary": ball.commentary,
        "overCompleted": ball.over_completed,
        "inningsCompleted": ball.innings_completed,
        "matchCompleted": ball.match_completed,
        "timestamp": (
            ball.created_at.isoformat() if ball.created_at else datetime.now(timezone.utc).isoformat()
        ),
    }


def _roster_for_innings(innings_num: int) -> tuple[list[str], list[str]]:
    if innings_num == 1:
        return TEAM_A_BATTERS, TEAM_B_BOWLERS
    return TEAM_B_BATTERS, TEAM_A_BOWLERS


def _pick_next_batter(batting_order: list[str], wickets: int, striker: str, non_striker: str) -> str:
    idx = min(wickets + 1, len(batting_order) - 1)
    candidate = batting_order[idx]
    if candidate not in (striker, non_striker):
        return candidate
    for p in batting_order:
        if p not in (striker, non_striker):
            return p
    return batting_order[-1]


def _pick_delivery_outcome(innings: Innings, max_overs: int) -> dict:
    """Weighted realistic T20 cricket ball outcomes."""
    over_idx = innings.legal_balls // 6
    death_overs = over_idx >= max(max_overs - 4, 1)

    roll = random.random()
    if roll < 0.045:
        return {"extra_type": "wide", "extra_runs": 1, "bat_runs": 0, "is_legal": False, "wicket": False}
    if roll < 0.06:
        bat_on_nb = random.choices([0, 1, 4, 6], weights=[35, 30, 25, 10])[0]
        return {"extra_type": "noball", "extra_runs": 1, "bat_runs": bat_on_nb, "is_legal": False, "wicket": False}
    if roll < 0.072:
        bye_runs = random.choices([1, 2], weights=[80, 20])[0]
        extra_t = random.choice(["bye", "legbye"])
        return {"extra_type": extra_t, "extra_runs": bye_runs, "bat_runs": 0, "is_legal": True, "wicket": False}
    if roll < (0.125 if death_overs else 0.11):
        wtype = random.choice(WICKET_TYPES)
        return {"extra_type": None, "extra_runs": 0, "bat_runs": 0, "is_legal": True, "wicket": True, "wicket_type": wtype}

    if death_overs:
        bat_runs = random.choices([0, 1, 2, 3, 4, 6], weights=[18, 30, 12, 2, 22, 16])[0]
    else:
        bat_runs = random.choices([0, 1, 2, 3, 4, 6], weights=[30, 36, 11, 2, 14, 7])[0]

    return {"extra_type": None, "extra_runs": 0, "bat_runs": bat_runs, "is_legal": True, "wicket": False}


def reset_match(db: Session, match_id: str, keep_seq: bool = True) -> Match:
    """
    Reset a match for a fresh innings 1.
    When keep_seq=True (default for endless demo), seq keeps monotonically increasing
    so WebSocket clients never see duplicate/restarted sequence numbers.
    """
    match = db.get(Match, match_id)
    if not match:
        raise ValueError(f"Match {match_id} not found")

    if not keep_seq:
        db.execute(delete(Ball).where(Ball.match_id == match_id))
        match.last_seq = 0

    match.current_start_seq = match.last_seq
    db.execute(delete(Innings).where(Innings.match_id == match_id))
    db.execute(delete(Prediction).where(Prediction.match_id == match_id))
    match.status = "live"
    match.current_innings = 1
    match.result_text = ""
    match.match_number += 1
    match.updated_at = datetime.now(timezone.utc)

    innings_1 = Innings(
        match_id=match.id,
        innings_number=1,
        batting_team=match.team_a,
        batting_code=match.team_a_code,
        bowling_team=match.team_b,
        bowling_code=match.team_b_code,
        total_runs=0,
        wickets=0,
        legal_balls=0,
        extras=0,
        striker=TEAM_A_BATTERS[0],
        non_striker=TEAM_A_BATTERS[1],
        current_bowler=TEAM_B_BOWLERS[0],
        is_completed=False,
    )
    db.add(innings_1)
    db.commit()
    db.refresh(match)
    return match


def generate_next_ball(db: Session, match_id: str) -> tuple[Ball, int]:
    """
    Generates one realistic cricket delivery, updates innings/match totals,
    scores predictions on over completion, and returns (ball, scored_predictions_count).
    """
    match = db.get(Match, match_id)
    if not match:
        raise ValueError(f"Match {match_id} not found")

    # Auto-restart endless demo match if it previously completed
    if match.status == "completed":
        reset_match(db, match_id, keep_seq=True)
        match = db.get(Match, match_id)

    innings = db.scalar(
        select(Innings).where(
            Innings.match_id == match.id,
            Innings.innings_number == match.current_innings,
        )
    )
    if not innings:
        innings = Innings(
            match_id=match.id,
            innings_number=1,
            batting_team=match.team_a,
            batting_code=match.team_a_code,
            bowling_team=match.team_b,
            bowling_code=match.team_b_code,
            striker=TEAM_A_BATTERS[0],
            non_striker=TEAM_A_BATTERS[1],
            current_bowler=TEAM_B_BOWLERS[0],
        )
        db.add(innings)
        db.flush()

    batting_order, bowling_order = _roster_for_innings(innings.innings_number)
    outcome = _pick_delivery_outcome(innings, match.max_overs)

    current_over = innings.legal_balls // 6
    ball_in_over_before = innings.legal_balls % 6
    is_legal = bool(outcome["is_legal"])
    ball_number = ball_in_over_before + 1 if is_legal else max(ball_in_over_before, 1)

    bat_runs = int(outcome["bat_runs"])
    extra_runs = int(outcome["extra_runs"])
    extra_type = outcome["extra_type"]
    total_delivery_runs = bat_runs + extra_runs
    is_wicket = bool(outcome["wicket"])
    wicket_type = outcome.get("wicket_type") if is_wicket else None
    is_boundary = bat_runs in (4, 6)

    batter_facing = innings.striker
    non_striker = innings.non_striker
    bowler = innings.current_bowler

    # Update innings totals
    innings.total_runs += total_delivery_runs
    innings.extras += extra_runs
    if is_legal:
        innings.legal_balls += 1
    if is_wicket:
        innings.wickets += 1

    # Display label
    if is_wicket:
        label = "W"
    elif extra_type == "wide":
        label = f"{extra_runs}Wd"
    elif extra_type == "noball":
        label = f"{total_delivery_runs}Nb"
    elif extra_type in ("bye", "legbye"):
        label = f"{extra_runs}{'B' if extra_type == 'bye' else 'Lb'}"
    else:
        label = str(bat_runs)

    over_completed = is_legal and (innings.legal_balls % 6 == 0)
    overs_display = _format_overs(innings.legal_balls)
    run_rate = _format_run_rate(innings.total_runs, innings.legal_balls)

    innings_completed = False
    match_completed = False

    if innings.wickets >= 10 or innings.legal_balls >= match.max_overs * 6:
        innings_completed = True
    if innings.innings_number == 2 and innings.target is not None and innings.total_runs >= innings.target:
        innings_completed = True
        match_completed = True

    if innings_completed:
        innings.is_completed = True
        if innings.innings_number == 1:
            target = innings.total_runs + 1
            next_inn = Innings(
                match_id=match.id,
                innings_number=2,
                batting_team=match.team_b,
                batting_code=match.team_b_code,
                bowling_team=match.team_a,
                bowling_code=match.team_a_code,
                total_runs=0,
                wickets=0,
                legal_balls=0,
                extras=0,
                target=target,
                striker=TEAM_B_BATTERS[0],
                non_striker=TEAM_B_BATTERS[1],
                current_bowler=TEAM_A_BOWLERS[0],
                is_completed=False,
            )
            db.add(next_inn)
            match.current_innings = 2
        else:
            match_completed = True
            match.status = "completed"
            if innings.target is not None and innings.total_runs >= innings.target:
                wkts_left = max(0, 10 - innings.wickets)
                match.result_text = f"{innings.batting_team} won by {wkts_left} wickets"
            elif innings.target is not None and innings.total_runs == innings.target - 1:
                match.result_text = "Match Tied!"
            else:
                margin = (innings.target - 1) - innings.total_runs if innings.target else 0
                match.result_text = f"{innings.bowling_team} won by {margin} runs"

    # Persist ball
    match.last_seq += 1
    seq = match.last_seq
    match.updated_at = datetime.now(timezone.utc)

    ball = Ball(
        match_id=match.id,
        seq=seq,
        innings=innings.innings_number,
        over=current_over,
        ball=ball_number,
        runs=total_delivery_runs,
        bat_runs=bat_runs,
        extra_runs=extra_runs,
        extra_type=extra_type,
        is_legal=is_legal,
        is_boundary=is_boundary,
        wicket=is_wicket,
        wicket_type=wicket_type,
        dismissed_player=batter_facing if is_wicket else None,
        batter=batter_facing,
        non_striker=non_striker,
        bowler=bowler,
        batting_team=innings.batting_team,
        bowling_team=innings.bowling_team,
        total_runs=innings.total_runs,
        total_wickets=innings.wickets,
        overs_display=overs_display,
        run_rate=run_rate,
        label=label,
        commentary="",
        over_completed=over_completed,
        innings_completed=innings_completed,
        match_completed=match_completed,
    )
    ball.commentary = fallback_commentary(ball_to_event(ball))
    db.add(ball)
    db.flush()

    # Rotate batter / bowler for next delivery if innings continues
    if not innings_completed:
        if is_wicket:
            innings.striker = _pick_next_batter(batting_order, innings.wickets, batter_facing, non_striker)
        elif (bat_runs + (extra_runs if extra_type in ("bye", "legbye") else 0)) % 2 == 1:
            innings.striker, innings.non_striker = non_striker, batter_facing

        if over_completed:
            innings.striker, innings.non_striker = innings.non_striker, innings.striker
            next_over = innings.legal_balls // 6
            innings.current_bowler = bowling_order[next_over % len(bowling_order)]

    # Score predictions when an over completes (or innings finishes mid-over)
    scored_count = 0
    if over_completed or innings_completed:
        scored_count = score_over_predictions(db, match.id, innings.innings_number, current_over)

    db.commit()
    db.refresh(ball)
    return ball, scored_count


async def _enrich_commentary_async(ball_id: int, match_id: str, seq: int, event_payload: dict) -> None:
    """Runs asynchronously so score updates are never blocked by Gemini latency."""
    try:
        new_commentary = await generate_ai_commentary(event_payload)
        if not new_commentary:
            return
        with SessionLocal() as db:
            ball = db.get(Ball, ball_id)
            if ball:
                ball.commentary = new_commentary
                db.commit()
        await ws_manager.broadcast_event(
            match_id,
            {
                "type": "commentary_update",
                "matchId": match_id,
                "seq": seq,
                "commentary": new_commentary,
            },
        )
    except Exception as exc:
        logger.debug("Async commentary enrichment failed for seq %s: %s", seq, exc)


async def emit_ball_and_broadcast(match_id: str, async_commentary: bool = True) -> Optional[dict]:
    innings_highlights = None
    with SessionLocal() as db:
        match = db.get(Match, match_id)
        restarting = match is not None and match.status == "completed"
        ball, scored_count = generate_next_ball(db, match_id)
        current_match = db.get(Match, match_id)
        match_number = current_match.match_number
        event = ball_to_event(ball)
        ball_id = ball.id
        seq = ball.seq
        leaderboard_payload = get_leaderboard_entries(db, match_id) if scored_count > 0 else None
        if ball.innings_completed and current_match:
            innings_highlights = {
                "type": "innings_summary",
                "matchId": match_id,
                "innings": ball.innings,
                "highlights": generate_innings_highlights(db, current_match, ball.innings),
            }

    if restarting:
        await ws_manager.broadcast_event(
            match_id,
            {"type": "match_reset", "matchId": match_id, "matchNumber": match_number},
        )
    await ws_manager.broadcast_ball(match_id, event)

    if leaderboard_payload is not None:
        await ws_manager.broadcast_event(
            match_id,
            {
                "type": "leaderboard_update",
                "matchId": match_id,
                "entries": leaderboard_payload,
            },
        )

    if innings_highlights is not None:
        await ws_manager.broadcast_event(match_id, innings_highlights)

    if async_commentary:
        asyncio.create_task(_enrich_commentary_async(ball_id, match_id, seq, event))

    return event


class MatchSimulatorService:
    def __init__(self):
        self._task: Optional[asyncio.Task] = None
        self._running: bool = False

    @property
    def is_running(self) -> bool:
        return self._running and self._task is not None and not self._task.done()

    def start(self) -> None:
        if self.is_running:
            return
        self._running = True
        self._task = asyncio.create_task(self._loop())
        logger.info("Match simulator started.")

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
        logger.info("Match simulator stopped.")

    async def _loop(self) -> None:
        settings = get_settings()
        interval = max(1.0, float(settings.simulator_interval_seconds))
        while self._running:
            try:
                with SessionLocal() as db:
                    active_ids = list(
                        db.scalars(select(Match.id).where(Match.is_simulating.is_(True))).all()
                    )
                for mid in active_ids:
                    await emit_ball_and_broadcast(mid, async_commentary=True)
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.exception("Error inside match simulator loop: %s", exc)
            await asyncio.sleep(interval)


simulator_service = MatchSimulatorService()
